// asterisk-ami.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { NodeSSH } from 'node-ssh';
import * as path from 'path';
import * as fs from 'fs';

interface RecordingInfo {
    fileName: string;
    filePath: string;
    fileSize: number;
    duration?: number;
}

@Injectable()
export class AsteriskAMIService {
    private readonly logger = new Logger(AsteriskAMIService.name);
    private readonly ssh = new NodeSSH();

    private readonly sshHost: string;
    private readonly sshPort: string;
    private readonly sshUser: string;
    private readonly sshKey: string;

    private readonly RECORDINGS_DIR = '/var/spool/asterisk/monitor';
    private readonly AUDIO_MESSAGES_DIR = '/var/lib/asterisk/sounds/custom';
    private readonly LOCAL_RECORDINGS_DIR = path.join(process.cwd(), 'recordings');

    // Cache to track if audio files exist
    private audioFileCache = new Map<string, boolean>();

    constructor() {
        this.sshHost = process.env.ASTERISK_SSH_HOST || '';
        this.sshPort = process.env.ASTERISK_SSH_PORT || '22';
        this.sshUser = process.env.ASTERISK_SSH_USER || '';
        this.sshKey = process.env.ASTERISK_SSH_KEY || '';

        if (!fs.existsSync(this.LOCAL_RECORDINGS_DIR)) {
            fs.mkdirSync(this.LOCAL_RECORDINGS_DIR, { recursive: true });
        }

        // Pre-warm: log which audio files exist so we know what's ready
        // Audio files should be pre-generated via generateAudioFile() before calls arrive
        setTimeout(() => this.preWarmAudioFiles(), 3000);
    }

    /**
     * Called on startup - checks which audio files exist so they're logged.
     * Prevents 7-second generation delay during live calls.
     */
    private async preWarmAudioFiles(): Promise<void> {
        try {
            await this.connectSSH();
            this.logger.log('[AUDIO] Pre-warming audio files check...');

            const files = ['welcome_message', 'out_of_office', 'not_open_yet'];
            for (const file of files) {
                const filePath = `${this.AUDIO_MESSAGES_DIR}/${file}.wav`;
                const result = await this.ssh.execCommand(
                    `test -f ${filePath} && echo "EXISTS" || echo "NOT_FOUND"`
                );
                const exists = result.stdout.trim() === 'EXISTS';
                this.audioFileCache.set(file, exists);
                this.logger.log(`[AUDIO] Pre-warm check ${file}: ${result.stdout.trim()}`);
            }

            this.logger.log('[AUDIO] ✅ Audio pre-warm check complete');
        } catch (err: any) {
            this.logger.warn(`[AUDIO] Pre-warm skipped (server not ready yet): ${err.message}`);
        }
    }

    private async connectSSH(): Promise<void> {
        if (!this.ssh.isConnected()) {
            await this.ssh.connect({
                host: this.sshHost,
                port: Number(this.sshPort),
                username: this.sshUser,
                privateKey: this.sshKey,
            });
            this.logger.log(`✅ Connected to SSH for AMI operations`);
        }
    }

    // =========================================================
    // BUSINESS HOURS HANDLING - MAIN ENTRY POINT
    // =========================================================

    /**
     * Handle business hours status for an inbound call.
     *
     * OPEN       → sets BUSINESS_HOURS_STATUS=OPEN variable so dialplan rings agent
     * CLOSED     → immediately redirects channel to [message-playback] (out_of_office)
     * NOT_OPEN_YET → immediately redirects channel to [message-playback] (not_open_yet)
     *
     * For CLOSED/NOT_OPEN_YET we use channel redirect (not setvar) to avoid the
     * race condition where dialplan checks the variable before NestJS sets it.
     */
    async handleBusinessHours(
        status: 'OPEN' | 'CLOSED' | 'NOT_OPEN_YET'
    ): Promise<{ success: boolean; message: string }> {
        await this.connectSSH();

        try {
            // Find the inbound channel (not the AppDial/outbound leg)
            // Use a more aggressive search with shorter timeout
            const findCmd = `timeout 2 sudo asterisk -rx "core show channels concise" | grep "PJSIP" | grep -v "AppDial" | head -1 | cut -d'!' -f1`;
            const channelResult = await this.ssh.execCommand(findCmd);
            const channel = channelResult.stdout.trim();

            if (!channel) {
                this.logger.warn('[CHANNEL] No active channel found for handleBusinessHours');
                return { success: false, message: 'No active channel found' };
            }

            this.logger.log(`[CHANNEL] handleBusinessHours: status=${status} channel=${channel}`);

            if (status === 'OPEN') {
                // Set variable - dialplan will read it and ring the agent
                const setCmd = `sudo asterisk -rx "dialplan set chanvar ${channel} BUSINESS_HOURS_STATUS OPEN"`;
                const result = await this.ssh.execCommand(setCmd);
                this.logger.log(`[CHANNEL] Set OPEN result: ${result.stdout}`);
                return { success: true, message: 'BUSINESS_HOURS_STATUS=OPEN set on channel' };
            }

            // CLOSED or NOT_OPEN_YET: redirect immediately — no race condition
            const audioFile = status === 'NOT_OPEN_YET' ? 'not_open_yet' : 'out_of_office';

            this.logger.log(`[CHANNEL] Redirecting channel to message-playback: ${audioFile}`);

            // Syntax: channel redirect <channel> <context>,<exten>,<priority>
            const redirectCmd = `sudo asterisk -rx "channel redirect ${channel} message-playback,${audioFile},1"`;
            const redirectResult = await this.ssh.execCommand(redirectCmd);

            this.logger.log(`[CHANNEL] Redirect result: ${redirectResult.stdout}`);

            if (redirectResult.stderr?.trim()) {
                this.logger.warn(`[CHANNEL] Redirect stderr: ${redirectResult.stderr}`);
            }

            return {
                success: true,
                message: `Channel redirected to message-playback for: ${audioFile}`
            };
        } catch (error: any) {
            this.logger.error(`[CHANNEL] ❌ handleBusinessHours error: ${error.message}`);
            return { success: false, message: error.message };
        }
    }

    // =========================================================
    // AUDIO FILE GENERATION - OPTIMIZED
    // =========================================================

    /**
     * Generate audio file from text - OPTIMIZED VERSION.
     * - Checks cache first before hitting filesystem
     * - Returns immediately if file exists
     * - Uses faster generation settings
     * 
     * Call this BEFORE handleBusinessHours so the file is ready when dialplan plays it.
     */
    async generateAudioFile(
        message: string,
        messageType: 'welcome' | 'closed' | 'not_open_yet'
    ): Promise<{ success: boolean; message: string }> {
        const fileMap = {
            'welcome':      'welcome_message',
            'closed':       'out_of_office',
            'not_open_yet': 'not_open_yet'
        };

        const audioFileName = fileMap[messageType];

        // Check cache first - avoid SSH call if we know file exists
        if (this.audioFileCache.get(audioFileName) === true) {
            this.logger.log(`[AUDIO] ⚡ Cache hit: ${audioFileName} exists`);
            return { success: true, message: `Audio file ready (cached): ${audioFileName}` };
        }

        await this.connectSSH();

        try {
            const audioFilePath = `${this.AUDIO_MESSAGES_DIR}/${audioFileName}.wav`;

            this.logger.log(`[AUDIO] Checking if audio file exists: ${audioFileName}`);

            const checkResult = await this.ssh.execCommand(
                `test -f ${audioFilePath} && echo "EXISTS" || echo "NOT_FOUND"`
            );

            if (checkResult.stdout.trim() === 'EXISTS') {
                this.logger.log(`[AUDIO] ✅ Audio file already exists: ${audioFileName}`);
                this.audioFileCache.set(audioFileName, true);
                return { success: true, message: `Audio file ready: ${audioFileName}` };
            }

            this.logger.log(`[AUDIO] 🔧 Generating audio file: ${audioFileName}`);

            // Ensure directory exists with correct permissions
            await this.ssh.execCommand(`sudo mkdir -p ${this.AUDIO_MESSAGES_DIR}`);
            await this.ssh.execCommand(`sudo chown -R asterisk:asterisk ${this.AUDIO_MESSAGES_DIR}`);
            await this.ssh.execCommand(`sudo chmod -R 755 ${this.AUDIO_MESSAGES_DIR}`);

            // Escape message for shell
            const escapedMessage = message.replace(/"/g, '\\"').replace(/'/g, "'\\''");
            const tempFile = `/tmp/${audioFileName}_${Date.now()}.wav`;

            // OPTIMIZED: Generate 8kHz 16-bit mono WAV with faster settings
            // Increased speed (-s 160) and adjusted pitch for better clarity
            const generateCmd = `timeout 5 espeak "${escapedMessage}" -v en-us+f3 -s 160 -p 55 --stdout | sox - -r 8000 -c 1 -b 16 ${tempFile}`;
            const generateResult = await this.ssh.execCommand(generateCmd);

            if (generateResult.code !== 0) {
                this.logger.error(`[AUDIO] espeak/sox failed: ${generateResult.stderr}`);
                throw new Error('Failed to generate audio file');
            }

            // Move to final location
            await this.ssh.execCommand(`sudo mv ${tempFile} ${audioFilePath}`);
            await this.ssh.execCommand(`sudo chown asterisk:asterisk ${audioFilePath}`);
            await this.ssh.execCommand(`sudo chmod 644 ${audioFilePath}`);

            this.logger.log(`[AUDIO] ✅ Audio file generated: ${audioFileName}`);
            this.audioFileCache.set(audioFileName, true);

            return { success: true, message: `Audio file generated: ${audioFileName}` };
        } catch (error: any) {
            this.logger.error(`[AUDIO] ❌ generateAudioFile error: ${error.message}`);
            this.audioFileCache.set(audioFileName, false);
            return { success: false, message: error.message };
        }
    }

    /**
     * Delete cached audio file so it will be regenerated on next call.
     * Call this when the message text changes in settings.
     */
    async regenerateAudioMessage(
        messageType: 'welcome' | 'closed' | 'not_open_yet'
    ): Promise<{ success: boolean; message: string }> {
        await this.connectSSH();

        try {
            const fileMap = {
                'welcome':      'welcome_message',
                'closed':       'out_of_office',
                'not_open_yet': 'not_open_yet'
            };

            const audioFileName = fileMap[messageType];
            const audioFilePath = `${this.AUDIO_MESSAGES_DIR}/${audioFileName}.wav`;

            this.logger.log(`[AUDIO] Deleting cached audio file: ${audioFileName}`);
            await this.ssh.execCommand(`sudo rm -f ${audioFilePath}`);
            
            // Clear cache
            this.audioFileCache.set(audioFileName, false);
            
            this.logger.log(`[AUDIO] ✅ Cached audio deleted: ${audioFileName}`);

            return {
                success: true,
                message: `Audio cache cleared for ${messageType}. New audio will be generated on next call.`
            };
        } catch (error: any) {
            this.logger.error(`[AUDIO] ❌ regenerateAudioMessage error: ${error.message}`);
            return { success: false, message: error.message };
        }
    }

    /**
     * Get audio message file stream for preview/download
     */
    async getAudioMessageStream(messageType: string): Promise<{
        stream: any;
        contentType: string;
        fileSize: number;
    }> {
        await this.connectSSH();

        const remotePath = `${this.AUDIO_MESSAGES_DIR}/${messageType}.wav`;
        const localPath = path.join(this.LOCAL_RECORDINGS_DIR, `${messageType}_preview.wav`);

        try {
            await this.ssh.getFile(localPath, remotePath);
            const stats = fs.statSync(localPath);
            const stream = fs.createReadStream(localPath);
            return { stream, contentType: 'audio/wav', fileSize: stats.size };
        } catch (error: any) {
            this.logger.error(`Error getting audio message: ${error.message}`);
            throw new Error(`Audio message not found: ${messageType}`);
        }
    }

    // =========================================================
    // LEGACY PLAY METHODS (kept for compatibility)
    // =========================================================

    /**
     * @deprecated Use handleBusinessHours('CLOSED' | 'NOT_OPEN_YET') instead.
     * Redirects channel to [message-playback] dialplan context then hangs up.
     */
    async playMessageAndHangup(
        channelId: string,
        message: string,
        messageType: 'welcome' | 'closed' | 'not_open_yet'
    ): Promise<{ success: boolean; message: string }> {
        // Ensure audio file exists first
        await this.generateAudioFile(message, messageType);
        // Then redirect
        const status = messageType === 'not_open_yet' ? 'NOT_OPEN_YET' : 'CLOSED';
        return this.handleBusinessHours(status);
    }

    /**
     * @deprecated Use handleBusinessHours('OPEN') instead.
     * Redirects channel to [message-playback-no-hangup] dialplan context.
     */
    async playCustomMessage(
        channelId: string,
        message: string,
        messageType: 'welcome' | 'closed' | 'not_open_yet'
    ): Promise<{ success: boolean; message: string }> {
        await this.generateAudioFile(message, messageType);
        return this.handleBusinessHours('OPEN');
    }

    // =========================================================
    // RECORDING MANAGEMENT
    // =========================================================

    async startRecording(
        channelId: string,
        recordingId: string,
        projectId: string
    ): Promise<string> {
        await this.connectSSH();

        const fileName = `${recordingId}.wav`;
        this.logger.log(`[DEBUG] Starting recording with recordingId: ${recordingId}`);

        try {
            const findChannelCmd = `sudo asterisk -rx "core show channels verbose" | grep "PJSIP" | grep -v "AppDial" | head -1 | awk '{print $1}'`;
            const channelResult = await this.ssh.execCommand(findChannelCmd);
            const channel = channelResult.stdout.trim();

            if (!channel || !channel.startsWith('PJSIP/')) {
                this.logger.error('No active PJSIP channels found');
                throw new Error('No active channels available for recording. Please ensure a call is in progress.');
            }

            this.logger.log(`Found active channel: ${channel}`);

            const fullPath = `${this.RECORDINGS_DIR}/${fileName}`;
            const recordCmd = `sudo asterisk -rx "mixmonitor start ${channel} ${fullPath} b"`;
            const result = await this.ssh.execCommand(recordCmd);

            this.logger.log(`[DEBUG] MixMonitor result: ${result.stdout}`);
            if (result.stderr) this.logger.warn(`[DEBUG] MixMonitor stderr: ${result.stderr}`);

            if (result.stdout.includes('No channel')) {
                throw new Error('Channel not found - call may have ended');
            }

            await new Promise(resolve => setTimeout(resolve, 2000));
            return fileName;
        } catch (error: any) {
            this.logger.error(`Error starting recording: ${error.message}`);
            throw error;
        }
    }

    async stopRecording(recordingFilename: string): Promise<RecordingInfo> {
        await this.connectSSH();

        this.logger.log(`[DEBUG] Stopping recording with filename: ${recordingFilename}`);

        const remotePath = `${this.RECORDINGS_DIR}/${recordingFilename}`;
        const localPath = path.join(this.LOCAL_RECORDINGS_DIR, recordingFilename);

        try {
            const recordingId = recordingFilename.replace('.wav', '');

            const findChannelCmd = `sudo asterisk -rx "core show channels verbose" | grep "PJSIP" | grep -v "AppDial" | head -1 | awk '{print $1}'`;
            const channelResult = await this.ssh.execCommand(findChannelCmd);
            const actualChannel = channelResult.stdout.trim();

            if (actualChannel) {
                await this.ssh.execCommand(`sudo asterisk -rx "mixmonitor stop ${actualChannel}"`);
                this.logger.log(`Recording stop command executed for: ${actualChannel}`);
            }

            await new Promise(resolve => setTimeout(resolve, 3000));

            const checkResult = await this.ssh.execCommand(
                `test -f ${remotePath} && echo "EXISTS" || echo "NOT_FOUND"`
            );

            this.logger.log(`[DEBUG] File exists check: ${checkResult.stdout.trim()}`);

            if (checkResult.stdout.trim() !== 'EXISTS') {
                this.logger.warn(`Recording file not found at: ${remotePath}`);

                const findResult = await this.ssh.execCommand(
                    `find ${this.RECORDINGS_DIR} -name "*${recordingId}*" -type f`
                );
                this.logger.log(`[DEBUG] Search for files: ${findResult.stdout}`);

                if (findResult.stdout.trim()) {
                    const foundPath = findResult.stdout.trim().split('\n')[0];
                    this.logger.log(`Found recording at: ${foundPath}`);
                    await this.ssh.execCommand(`cp ${foundPath} ${remotePath}`);
                } else {
                    throw new Error(`Recording file not found: ${remotePath}`);
                }
            }

            const sizeResult = await this.ssh.execCommand(`stat -c%s ${remotePath}`);
            const fileSize = parseInt(sizeResult.stdout.trim(), 10);

            if (fileSize === 0) throw new Error('Recording file is empty');

            let duration = 0;
            try {
                const durationResult = await this.ssh.execCommand(
                    `soxi -D ${remotePath} 2>/dev/null || echo "0"`
                );
                duration = Math.floor(parseFloat(durationResult.stdout.trim()));

                if (duration === 0) {
                    const ffprobeResult = await this.ssh.execCommand(
                        `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 ${remotePath} 2>/dev/null || echo "0"`
                    );
                    duration = Math.floor(parseFloat(ffprobeResult.stdout.trim()));
                }
            } catch (err) {
                this.logger.warn('Could not determine recording duration');
            }

            await this.ssh.getFile(localPath, remotePath);
            this.logger.log(`Recording downloaded: ${recordingFilename} (${fileSize} bytes, ${duration}s)`);

            return { fileName: recordingFilename, filePath: localPath, fileSize, duration };
        } catch (error: any) {
            this.logger.error(`Error stopping recording: ${error.message}`);
            throw error;
        }
    }

    // =========================================================
    // MUTE MANAGEMENT
    // =========================================================

    async muteCall(
        channelId: string,
        mute: boolean
    ): Promise<{ success: boolean; message: string }> {
        await this.connectSSH();

        try {
            const findChannelCmd = `sudo asterisk -rx "core show channels verbose" | grep -i "${channelId}" | head -1 | awk '{print $1}'`;
            const channelResult = await this.ssh.execCommand(findChannelCmd);
            const actualChannel = channelResult.stdout.trim() || channelId;

            if (mute) {
                const result = await this.ssh.execCommand(
                    `sudo asterisk -rx "channel mute ${actualChannel}"`
                );
                if (result.code === 0 || result.stdout.includes('muted')) {
                    this.logger.log(`✅ Channel muted: ${actualChannel}`);
                    return { success: true, message: 'Call muted successfully' };
                }
                throw new Error(result.stderr || 'Failed to mute channel');
            } else {
                const result = await this.ssh.execCommand(
                    `sudo asterisk -rx "channel unmute ${actualChannel}"`
                );
                if (result.code === 0 || result.stdout.includes('unmuted')) {
                    this.logger.log(`✅ Channel unmuted: ${actualChannel}`);
                    return { success: true, message: 'Call unmuted successfully' };
                }
                throw new Error(result.stderr || 'Failed to unmute channel');
            }
        } catch (error: any) {
            this.logger.error(`❌ Mute error: ${error.message}`);
            return { success: false, message: error.message };
        }
    }

    // =========================================================
    // HOLD MANAGEMENT
    // =========================================================

    async holdCall(
        channelId: string,
        hold: boolean
    ): Promise<{ success: boolean; message: string }> {
        await this.connectSSH();

        try {
            const findChannelCmd = `sudo asterisk -rx "core show channels verbose" | grep -i "${channelId}" | head -1 | awk '{print $1}'`;
            const channelResult = await this.ssh.execCommand(findChannelCmd);
            const actualChannel = channelResult.stdout.trim() || channelId;

            if (hold) {
                await this.ssh.execCommand(`sudo asterisk -rx "moh start ${actualChannel}"`);
                await this.ssh.execCommand(`sudo asterisk -rx "channel mute ${actualChannel}"`);
                this.logger.log(`✅ Call placed on hold: ${actualChannel}`);
                return { success: true, message: 'Call placed on hold' };
            } else {
                await this.ssh.execCommand(`sudo asterisk -rx "moh stop ${actualChannel}"`);
                await this.ssh.execCommand(`sudo asterisk -rx "channel unmute ${actualChannel}"`);
                this.logger.log(`✅ Call resumed: ${actualChannel}`);
                return { success: true, message: 'Call resumed' };
            }
        } catch (error: any) {
            this.logger.error(`❌ Hold error: ${error.message}`);
            return { success: false, message: error.message };
        }
    }

    // =========================================================
    // DTMF SUPPORT
    // =========================================================

    async sendDTMF(
        channelId: string,
        digits: string
    ): Promise<{ success: boolean; message: string }> {
        await this.connectSSH();

        try {
            const findChannelCmd = `sudo asterisk -rx "core show channels verbose" | grep -i "${channelId}" | head -1 | awk '{print $1}'`;
            const channelResult = await this.ssh.execCommand(findChannelCmd);
            const actualChannel = channelResult.stdout.trim() || channelId;

            await this.ssh.execCommand(
                `sudo asterisk -rx "channel send ${actualChannel} dtmf ${digits}"`
            );
            this.logger.log(`✅ DTMF sent to ${actualChannel}: ${digits}`);

            return { success: true, message: `DTMF digits sent: ${digits}` };
        } catch (error: any) {
            this.logger.error(`❌ DTMF error: ${error.message}`);
            return { success: false, message: error.message };
        }
    }

    // =========================================================
    // CHANNEL INFORMATION
    // =========================================================

    async getChannelInfo(channelId: string): Promise<any> {
        await this.connectSSH();

        try {
            const result = await this.ssh.execCommand(
                `sudo asterisk -rx "core show channel ${channelId}"`
            );
            return {
                channelId,
                info: result.stdout,
                exists: !result.stdout.includes('No such channel')
            };
        } catch (error: any) {
            this.logger.error(`Error getting channel info: ${error.message}`);
            return null;
        }
    }

    async getActiveChannels(): Promise<string[]> {
        await this.connectSSH();

        try {
            const result = await this.ssh.execCommand(
                `sudo asterisk -rx "core show channels" | grep -v "active call" | awk '{print $1}'`
            );
            return result.stdout
                .split('\n')
                .filter(line => line.trim() && line.includes('PJSIP'))
                .map(line => line.trim());
        } catch (error: any) {
            this.logger.error(`Error getting active channels: ${error.message}`);
            return [];
        }
    }

    // =========================================================
    // RECORDING FILE MANAGEMENT
    // =========================================================

    async getRecordingStream(recordingId: string): Promise<{
        stream: fs.ReadStream;
        contentType: string;
        fileSize: number;
    }> {
        const fileName = `${recordingId}.wav`;
        const localPath = path.join(this.LOCAL_RECORDINGS_DIR, fileName);

        if (!fs.existsSync(localPath)) {
            throw new Error(`Recording file not found: ${fileName}`);
        }

        const stats = fs.statSync(localPath);
        const stream = fs.createReadStream(localPath);

        return { stream, contentType: 'audio/wav', fileSize: stats.size };
    }

    async deleteRecording(recordingId: string): Promise<void> {
        const fileName = `${recordingId}.wav`;
        const localPath = path.join(this.LOCAL_RECORDINGS_DIR, fileName);

        if (fs.existsSync(localPath)) {
            fs.unlinkSync(localPath);
            this.logger.log(`✅ Recording deleted locally: ${fileName}`);
        }

        try {
            await this.connectSSH();
            await this.ssh.execCommand(`sudo rm -f ${this.RECORDINGS_DIR}/${fileName}`);
            this.logger.log(`✅ Recording deleted from server: ${fileName}`);
        } catch (error) {
            this.logger.warn(`Could not delete from server: ${error}`);
        }
    }

    async listRecordings(): Promise<string[]> {
        if (!fs.existsSync(this.LOCAL_RECORDINGS_DIR)) return [];

        return fs.readdirSync(this.LOCAL_RECORDINGS_DIR)
            .filter(file => file.endsWith('.wav'))
            .map(file => file.replace('.wav', ''));
    }

    // =========================================================
    // CLEANUP
    // =========================================================

    async disconnect(): Promise<void> {
        if (this.ssh.isConnected()) {
            this.ssh.dispose();
            this.logger.log('SSH connection closed');
        }
    }
}