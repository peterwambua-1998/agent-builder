// call-center.service.ts
import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Op } from 'sequelize';
import { Call } from '../models/call.model';
import { Contact } from '../models/contact.model';
import { CallLog } from '../models/call-log.model';
import { Recording } from '../models/recording.model';
import { CreateCallDto, UpdateCallDto } from '../dto/create-call.dto';
import {
    CreateContactDto,
    UpdateContactDto,
    SearchContactDto
} from '../dto/create-contact.dto';
import { CreateRecordingDto, UpdateRecordingDto } from '../dto/recording.dto';
import { InjectModel } from '@nestjs/sequelize';
import { AsteriskAMIService } from '../trunk/services/Asterisk ami.service';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CallCenterService {
    constructor(
        @InjectModel(Call)
        private readonly callModel: typeof Call,

        @InjectModel(Contact)
        private readonly contactModel: typeof Contact,

        @InjectModel(CallLog)
        private readonly callLogModel: typeof CallLog,

        @InjectModel(Recording)
        private readonly recordingModel: typeof Recording,

        private readonly asteriskAMIService: AsteriskAMIService,

        @Inject('ADMIN_SERVICE')
        private readonly adminClient: ClientProxy,
    ) {}

    // ============ SETTINGS HELPER METHODS ============

    private async getCallCenterSettings(projectId: string, userId: string): Promise<any> {
        try {
            const settings = await firstValueFrom(
                this.adminClient.send('callcentersettings.get', { projectId, userId })
            );

            if (!settings || (settings as any).error) {
                console.warn('[CallCenter] No settings found, using defaults');
                return this.getDefaultSettings();
            }

            return settings;
        } catch (error) {
            console.error('[CallCenter] Error fetching settings:', error);
            return this.getDefaultSettings();
        }
    }

    private getDefaultSettings() {
        return {
            maxWaitTime: 5,
            use24HourFormat: true,
            welcomeMessage: 'Welcome to our call center. Your call is important to us.',
            outOfOfficeMessage: 'We are currently closed. Please call back during business hours.',
            notOpenYetMessage: 'Our call center is not open yet. Please try again later.',
            businessHours: this.getDefaultBusinessHours(),
            stats: {
                active_agents: 0,
                total_agents: 0,
                current_queue: 0,
                avg_wait_time: 0,
                avg_handling_time: 0
            }
        };
    }

    private getDefaultBusinessHours() {
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        return days.map(day => ({
            dayOfWeek: day,
            isOpen: day !== 'Sunday',
            startTime: '08:00',
            endTime: '17:00',
            partialClosure: false,
            closureStart: null,
            closureEnd: null
        }));
    }

    private isCallCenterOpen(settings: any): {
        isOpen: boolean;
        message?: string;
        messageType?: 'welcome' | 'closed' | 'not_open_yet';
        businessHoursStatus?: 'OPEN' | 'CLOSED' | 'NOT_OPEN_YET';
    } {
        const now = new Date();
        const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
        const currentTime = now.toTimeString().substring(0, 5); // HH:MM

        const todaySchedule = settings.businessHours?.find(
            (schedule: any) => schedule.dayOfWeek === currentDay
        );

        // Day not configured or marked closed
        if (!todaySchedule || !todaySchedule.isOpen) {
            return {
                isOpen: false,
                message: settings.outOfOfficeMessage,
                messageType: 'closed',
                businessHoursStatus: 'CLOSED'
            };
        }

        // Before opening time
        if (currentTime < todaySchedule.startTime) {
            return {
                isOpen: false,
                message: settings.notOpenYetMessage,
                messageType: 'not_open_yet',
                businessHoursStatus: 'NOT_OPEN_YET'
            };
        }

        // After closing time
        if (currentTime > todaySchedule.endTime) {
            return {
                isOpen: false,
                message: settings.outOfOfficeMessage,
                messageType: 'closed',
                businessHoursStatus: 'CLOSED'
            };
        }

        // Partial closure (e.g. lunch break)
        if (
            todaySchedule.partialClosure &&
            todaySchedule.closureStart &&
            todaySchedule.closureEnd &&
            currentTime >= todaySchedule.closureStart &&
            currentTime <= todaySchedule.closureEnd
        ) {
            return {
                isOpen: false,
                message: 'We are currently on a break. Please call back shortly.',
                messageType: 'closed',
                businessHoursStatus: 'CLOSED'
            };
        }

        return { isOpen: true, businessHoursStatus: 'OPEN' };
    }

    // ============ CALL MANAGEMENT ============

    async createCall(
        createCallDto: CreateCallDto,
        userId: string,
        projectId: string
    ): Promise<Call | { success: boolean; callId: string; message?: string }> {
        const settings = await this.getCallCenterSettings(projectId, userId);

        const call = await this.callModel.create({
            ...createCallDto,
            userId,
            projectId,
            status: 'pending'
        });

        if (createCallDto.direction === 'inbound') {
            const openStatus = this.isCallCenterOpen(settings);

            // ── OUT OF HOURS ──────────────────────────────────────────────────
            if (!openStatus.isOpen) {
                console.log('[CallCenter] ⏰ Out of hours:', openStatus.businessHoursStatus);
                console.log('[CallCenter] Message:', openStatus.message);

                try {
                    // Step 1: Generate audio file FIRST (fast if already exists)
                    // This must complete before handleBusinessHours so dialplan
                    // finds the file when it tries to play it.
                    await this.asteriskAMIService.generateAudioFile(
                        openStatus.message!,
                        openStatus.messageType!
                    );

                    console.log(`[CallCenter] ✅ Audio ready for: ${openStatus.messageType}`);

                    // Step 2: Redirect the channel directly to [message-playback]
                    // This fires immediately — no race condition with dialplan Wait()
                    const result = await this.asteriskAMIService.handleBusinessHours(
                        openStatus.businessHoursStatus!
                    );

                    console.log(`[CallCenter] ✅ handleBusinessHours: ${result.message}`);

                } catch (error) {
                    console.error('[CallCenter] ❌ Error handling out-of-hours:', error);
                }

                // Update call record
                await call.update({
                    status: 'missed',
                    endedAt: new Date(),
                    metadata: {
                        ...createCallDto.metadata,
                        reason: 'outside_business_hours',
                        businessHoursStatus: openStatus.businessHoursStatus,
                        messageType: openStatus.messageType,
                        message: openStatus.message
                    }
                });

                await this.callLogModel.create({
                    callId: call.id,
                    userId,
                    projectId,
                    phoneNumber: createCallDto.phoneNumber,
                    direction: 'inbound',
                    duration: 0,
                    notes: `Out of hours - ${openStatus.messageType}: "${openStatus.message}"`,
                    status: 'missed',
                    createdAt: new Date()
                });

                return call;
            }

            // ── WITHIN BUSINESS HOURS ─────────────────────────────────────────
            console.log('[CallCenter] ✅ Within business hours - setting up call');

            try {
                // Pre-generate welcome audio so dialplan finds it immediately
                if (settings.welcomeMessage?.trim()) {
                    await this.asteriskAMIService.generateAudioFile(
                        settings.welcomeMessage,
                        'welcome'
                    );
                    console.log('[CallCenter] ✅ Welcome audio ready');
                }

                // Tell dialplan we are OPEN — it will read BUSINESS_HOURS_STATUS,
                // play welcome_message, then ring the agent
                const result = await this.asteriskAMIService.handleBusinessHours('OPEN');
                console.log(`[CallCenter] ✅ handleBusinessHours: ${result.message}`);

            } catch (error) {
                console.error('[CallCenter] ⚠️ Error in business hours setup (call will still ring):', error);
                // Not fatal — dialplan will still ring the agent
            }

            // Update call to ringing state
            await call.update({
                status: 'pending',
                metadata: {
                    ...createCallDto.metadata,
                    callState: 'ringing',
                    availableForPickup: true,
                    businessHoursStatus: 'OPEN'
                }
            });

            await this.callLogModel.create({
                callId: call.id,
                userId,
                projectId,
                phoneNumber: createCallDto.phoneNumber,
                direction: 'inbound',
                duration: 0,
                notes: 'Inbound call within business hours — ringing agent',
                status: 'pending',
                createdAt: new Date()
            });

            console.log('[CallCenter] ✅ Call ready for pickup');

            // Handle answerCall path
            if (createCallDto.metadata && (createCallDto.metadata as any).isAnswering) {
                console.log('[CallCenter] 📞 Answering call - updating to active');
                await call.update({
                    status: 'active',
                    startedAt: new Date(),
                    metadata: {
                        ...call.metadata,
                        callState: 'active',
                        answeredAt: new Date().toISOString()
                    }
                });
                return { success: true, callId: call.id, message: 'Call answered successfully' };
            }
        }

        return call;
    }

    async findAllCalls(
        userId: string,
        projectId: string,
        filters?: {
            status?: string;
            direction?: string;
            agentId?: string;
            startDate?: Date;
            endDate?: Date;
        }
    ): Promise<Call[]> {
        const where: any = { userId, projectId };

        if (filters?.status) where.status = filters.status;
        if (filters?.direction) where.direction = filters.direction;
        if (filters?.agentId) where.agentId = filters.agentId;

        if (filters?.startDate || filters?.endDate) {
            where.createdAt = {};
            if (filters.startDate) where.createdAt[Op.gte] = filters.startDate;
            if (filters.endDate) where.createdAt[Op.lte] = filters.endDate;
        }

        return this.callModel.findAll({ where, order: [['createdAt', 'DESC']] });
    }

    async findCallById(id: string, userId: string, projectId: string): Promise<Call> {
        const call = await this.callModel.findOne({ where: { id, userId, projectId } });
        if (!call) throw new NotFoundException('Call not found');
        return call;
    }

    async regenerateAudioMessages(
        projectId: string,
        userId: string
    ): Promise<{ success: boolean; message: string }> {
        try {
            console.log('[CallCenter] 🔄 Regenerating audio messages...');
            await this.asteriskAMIService.regenerateAudioMessage('welcome');
            await this.asteriskAMIService.regenerateAudioMessage('closed');
            await this.asteriskAMIService.regenerateAudioMessage('not_open_yet');
            console.log('[CallCenter] ✅ Audio cache cleared');
            return {
                success: true,
                message: 'Audio cache cleared. New messages will be generated on next call.'
            };
        } catch (error: any) {
            console.error('[CallCenter] ❌ Error regenerating audio:', error);
            return { success: false, message: error.message };
        }
    }

    async updateCall(
        id: string,
        updateCallDto: UpdateCallDto,
        userId: string,
        projectId: string
    ): Promise<Call> {
        const call = await this.findCallById(id, userId, projectId);
        return call.update(updateCallDto);
    }

    async deleteCall(id: string, userId: string, projectId: string): Promise<void> {
        const call = await this.findCallById(id, userId, projectId);
        await call.destroy();
    }

    async startCall(id: string, userId: string, projectId: string): Promise<Call> {
        const call = await this.findCallById(id, userId, projectId);
        return call.update({ status: 'active', startedAt: new Date() });
    }

    async activateCall(
        id: string,
        userId: string,
        projectId: string,
        agentId?: string
    ): Promise<Call> {
        const call = await this.callModel.findOne({ where: { id, userId, projectId } });
        if (!call) throw new NotFoundException('Call not found');
        if (call.status === 'active') return call;

        if (!['pending', 'ringing'].includes(call.status)) {
            throw new BadRequestException(`Cannot activate call in ${call.status} state`);
        }

        console.log(`[CallCenter] 📞 Activating call ${id}`);

        const updatedCall = await call.update({
            status: 'active',
            startedAt: call.startedAt || new Date(),
            agentId: agentId || userId,
            metadata: {
                ...(call.metadata as any || {}),
                callState: 'active',
                answeredAt: new Date().toISOString(),
                answeredBy: agentId || userId
            }
        });

        await this.callLogModel.create({
            callId: call.id,
            userId,
            projectId,
            phoneNumber: call.phoneNumber,
            direction: call.direction,
            duration: 0,
            agentId: agentId || userId,
            notes: `Call answered by agent ${agentId || userId}`,
            status: 'active',
            createdAt: new Date()
        });

        console.log(`[CallCenter] ✅ Call ${id} activated successfully`);
        return updatedCall;
    }

    async endCall(
        id: string,
        userId: string,
        projectId: string,
        duration: number
    ): Promise<Call> {
        const call = await this.findCallById(id, userId, projectId);
        const endedAt = new Date();
        const calculatedDuration =
            duration ||
            Math.floor(
                (endedAt.getTime() - (call.startedAt?.getTime() || endedAt.getTime())) / 1000
            );

        await this.stopActiveRecordings(id, userId, projectId);

        return call.update({ status: 'completed', endedAt, duration: calculatedDuration });
    }

    // ============ MUTE MANAGEMENT ============

    async muteCall(
        id: string,
        mute: boolean,
        userId: string,
        projectId: string
    ): Promise<{ success: boolean; message: string; call: Call }> {
        const call = await this.callModel.findOne({ where: { id, userId, projectId } });
        if (!call) throw new NotFoundException('Call not found');

        if (!['active', 'ringing', 'pending'].includes(call.status)) {
            throw new BadRequestException('Can only mute active calls');
        }

        const channelId = (call.metadata as any)?.channelId || id;
        const result = await this.asteriskAMIService.muteCall(channelId, mute);

        if (result.success) {
            const metadata = (call.metadata as any) || {};
            metadata.isMuted = mute;
            metadata.muteToggledAt = new Date();
            await call.update({ metadata });

            await this.callLogModel.create({
                callId: id,
                userId,
                projectId,
                phoneNumber: call.phoneNumber,
                direction: call.direction,
                duration: 0,
                notes: mute ? 'Call muted' : 'Call unmuted',
                status: call.status,
                createdAt: new Date()
            });
        }

        return { success: result.success, message: result.message, call };
    }

    // ============ HOLD MANAGEMENT ============

    async holdCall(
        id: string,
        hold: boolean,
        userId: string,
        projectId: string
    ): Promise<{ success: boolean; message: string; call: Call }> {
        const call = await this.callModel.findOne({ where: { id, userId, projectId } });
        if (!call) throw new NotFoundException('Call not found');

        if (!['active', 'ringing', 'pending'].includes(call.status)) {
            throw new BadRequestException('Can only hold active or ringing calls');
        }

        const channelId = (call.metadata as any)?.channelId || id;
        const result = await this.asteriskAMIService.holdCall(channelId, hold);

        if (result.success) {
            const metadata = (call.metadata as any) || {};
            metadata.onHold = hold;
            metadata.holdToggledAt = new Date();
            await call.update({ metadata });

            await this.callLogModel.create({
                callId: id,
                userId,
                projectId,
                phoneNumber: call.phoneNumber,
                direction: call.direction,
                duration: 0,
                notes: hold ? 'Call placed on hold' : 'Call resumed from hold',
                status: hold ? 'on_hold' : 'active',
                createdAt: new Date()
            });
        }

        return { success: result.success, message: result.message, call };
    }

    // ============ RECORDING MANAGEMENT ============

    async startRecording(
        callId: string,
        userId: string,
        projectId: string,
        createRecordingDto?: CreateRecordingDto
    ): Promise<Recording> {
        const call = await this.callModel.findOne({ where: { id: callId, userId, projectId } });
        if (!call) throw new NotFoundException('Call not found');

        if (!['active', 'ringing', 'pending'].includes(call.status)) {
            throw new BadRequestException('Can only record active or ringing calls');
        }

        const existingRecording = await this.recordingModel.findOne({
            where: { callId, status: 'recording' }
        });
        if (existingRecording) throw new BadRequestException('Recording already in progress');
        if (call.recordingStatus === 'RECORDING') throw new BadRequestException('Call is already being recorded');

        const recording = await this.recordingModel.create({
            callId,
            projectId,
            userId,
            status: 'recording',
            startedAt: new Date(),
            format: 'wav',
            metadata: createRecordingDto?.metadata || {}
        });

        const channelId = (call.metadata as any)?.channelId || callId;

        try {
            const recordingFilename = await this.asteriskAMIService.startRecording(
                channelId,
                recording.id,
                projectId
            );

            await call.update({ recordingFilename, recordingStatus: 'RECORDING' });

            await this.callLogModel.create({
                callId,
                userId,
                projectId,
                phoneNumber: call.phoneNumber,
                direction: call.direction,
                duration: 0,
                notes: `Recording started: ${recordingFilename}`,
                status: 'recording',
                recordingUrl: null,
                createdAt: new Date()
            });

            return recording;
        } catch (error: any) {
            await recording.destroy();
            throw new Error(`Failed to start recording: ${error.message}`);
        }
    }

    async stopRecording(callId: string, userId: string, projectId: string): Promise<Recording> {
        const recording = await this.recordingModel.findOne({
            where: { callId, projectId, status: 'recording' }
        });
        if (!recording) throw new NotFoundException('No active recording found for this call');

        const call = await this.callModel.findOne({ where: { id: callId } });
        if (!call) throw new NotFoundException('Call not found');
        if (!call.recordingFilename) throw new BadRequestException('No recording filename found for this call');
        if (call.recordingStatus !== 'RECORDING') {
            throw new BadRequestException(`Cannot stop recording. Current status: ${call.recordingStatus}`);
        }

        try {
            const fileInfo = await this.asteriskAMIService.stopRecording(call.recordingFilename);

            const endedAt = new Date();
            const duration = fileInfo.duration || Math.floor(
                (endedAt.getTime() - recording.startedAt.getTime()) / 1000
            );

            const fileUrl = `/api/call-center/recordings/${recording.id}/stream`;

            const updatedRecording = await recording.update({
                status: 'completed',
                endedAt,
                duration,
                fileUrl,
                fileSize: fileInfo.fileSize,
                metadata: {
                    ...recording.metadata,
                    fileName: fileInfo.fileName,
                    filePath: fileInfo.filePath,
                    recordingFilename: call.recordingFilename
                }
            });

            await call.update({ recordingUrl: fileUrl, recordingStatus: 'STOPPED' });

            await this.callLogModel.create({
                callId,
                userId,
                projectId,
                phoneNumber: call.phoneNumber,
                direction: call.direction,
                duration,
                notes: `Recording stopped: ${call.recordingFilename} (${duration}s)`,
                status: 'completed',
                recordingUrl: fileUrl,
                createdAt: new Date()
            });

            return updatedRecording;
        } catch (error: any) {
            await recording.update({
                status: 'failed',
                metadata: { ...recording.metadata, error: error.message }
            });
            await call.update({ recordingStatus: 'STOPPED' });
            throw new Error(`Failed to stop recording: ${error.message}`);
        }
    }

    async stopActiveRecordings(callId: string, userId: string, projectId: string): Promise<void> {
        const call = await this.callModel.findOne({
            where: { id: callId },
            attributes: ['id', 'recordingFilename', 'recordingStatus']
        });

        if (!call || !call.recordingFilename || call.recordingStatus !== 'RECORDING') return;

        const activeRecording = await this.recordingModel.findOne({
            where: { callId, status: 'recording' }
        });

        if (activeRecording) {
            try {
                await this.stopRecording(callId, userId, projectId);
            } catch (error) {
                console.error(`Error stopping active recording: ${error.message}`);
            }
        }
    }

    async findAllRecordings(
        userId: string,
        projectId: string,
        callId?: string
    ): Promise<Recording[]> {
        const where: any = { userId, projectId };
        if (callId) where.callId = callId;

        return this.recordingModel.findAll({
            where,
            include: [{ model: this.callModel, attributes: ['phoneNumber', 'direction', 'status'] }],
            order: [['createdAt', 'DESC']],
            limit: 50
        });
    }

    async findRecordingById(id: string, userId: string, projectId: string): Promise<Recording> {
        const recording = await this.recordingModel.findOne({ where: { id, userId, projectId } });
        if (!recording) throw new NotFoundException('Recording not found');
        return recording;
    }

    async deleteRecording(id: string, userId: string, projectId: string): Promise<void> {
        const recording = await this.findRecordingById(id, userId, projectId);

        try {
            await this.asteriskAMIService.deleteRecording(id);
        } catch (error) {
            console.error('Error deleting recording file:', error);
        }

        await this.callLogModel.create({
            callId: recording.callId,
            userId,
            projectId,
            phoneNumber: null,
            direction: null,
            duration: 0,
            notes: `Recording deleted: ${recording.id}`,
            status: 'deleted',
            createdAt: new Date()
        });

        await recording.destroy();
    }

    // ============ DTMF SUPPORT ============

    async sendDTMF(
        callId: string,
        digits: string,
        userId: string,
        projectId: string
    ): Promise<{ success: boolean; message: string }> {
        const call = await this.callModel.findOne({ where: { id: callId, userId, projectId } });
        if (!call) throw new NotFoundException('Call not found');

        if (!['active', 'ringing', 'pending'].includes(call.status)) {
            throw new BadRequestException('Can only send DTMF to active calls');
        }

        const channelId = (call.metadata as any)?.channelId || callId;
        const result = await this.asteriskAMIService.sendDTMF(channelId, digits);

        if (result.success) {
            await this.callLogModel.create({
                callId,
                userId,
                projectId,
                phoneNumber: call.phoneNumber,
                direction: call.direction,
                duration: 0,
                notes: `DTMF sent: ${digits}`,
                status: call.status,
                createdAt: new Date()
            });
        }

        return result;
    }

    // ============ CONTACT MANAGEMENT ============

    async createContact(
        createContactDto: CreateContactDto,
        userId: string,
        projectId: string
    ): Promise<Contact> {
        return this.contactModel.create({ ...createContactDto, userId, projectId });
    }

    async findAllContacts(userId: string, projectId: string): Promise<Contact[]> {
        return this.contactModel.findAll({ where: { userId, projectId }, order: [['name', 'ASC']] });
    }

    async searchContacts(
        searchDto: SearchContactDto,
        userId: string,
        projectId: string
    ): Promise<Contact[]> {
        const where: any = { userId, projectId };

        if (searchDto.query) {
            where[Op.or] = [
                { name: { [Op.iLike]: `%${searchDto.query}%` } },
                { phoneNumber: { [Op.iLike]: `%${searchDto.query}%` } },
                { email: { [Op.iLike]: `%${searchDto.query}%` } },
                { company: { [Op.iLike]: `%${searchDto.query}%` } }
            ];
        }

        if (searchDto.phoneNumber) where.phoneNumber = { [Op.iLike]: `%${searchDto.phoneNumber}%` };
        if (searchDto.email) where.email = { [Op.iLike]: `%${searchDto.email}%` };
        if (searchDto.name) where.name = { [Op.iLike]: `%${searchDto.name}%` };

        return this.contactModel.findAll({ where, order: [['name', 'ASC']] });
    }

    async findContactById(id: string, userId: string, projectId: string): Promise<Contact> {
        const contact = await this.contactModel.findOne({ where: { id, userId, projectId } });
        if (!contact) throw new NotFoundException('Contact not found');
        return contact;
    }

    async updateContact(
        id: string,
        updateContactDto: UpdateContactDto,
        userId: string,
        projectId: string
    ): Promise<Contact> {
        const contact = await this.findContactById(id, userId, projectId);
        return contact.update(updateContactDto);
    }

    async deleteContact(id: string, userId: string, projectId: string): Promise<void> {
        const contact = await this.findContactById(id, userId, projectId);
        await contact.destroy();
    }

    // ============ CALL LOGGING ============

    async logCall(data: {
        callId: string;
        userId: string;
        projectId?: string;
        phoneNumber?: string;
        direction?: 'inbound' | 'outbound';
        duration: number;
        agentId?: string;
        recordingUrl?: string;
        notes?: string;
        status?: string;
    }): Promise<CallLog> {
        return this.callLogModel.create({
            callId: data.callId,
            userId: data.userId,
            projectId: data.projectId,
            phoneNumber: data.phoneNumber,
            direction: data.direction,
            duration: data.duration,
            agentId: data.agentId,
            recordingUrl: data.recordingUrl,
            notes: data.notes,
            status: data.status || 'completed',
            createdAt: new Date()
        });
    }

    async findCallLogs(
        userId: string,
        projectId: string,
        filters?: {
            agentId?: string;
            direction?: string;
            startDate?: Date;
            endDate?: Date;
        }
    ): Promise<CallLog[]> {
        const where: any = { userId, projectId };

        if (filters?.agentId) where.agentId = filters.agentId;
        if (filters?.direction) where.direction = filters.direction;

        if (filters?.startDate || filters?.endDate) {
            where.createdAt = {};
            if (filters.startDate) where.createdAt[Op.gte] = filters.startDate;
            if (filters.endDate) where.createdAt[Op.lte] = filters.endDate;
        }

        return this.callLogModel.findAll({ where, order: [['createdAt', 'DESC']] });
    }

    async getCallStats(
        userId: string,
        projectId: string
    ): Promise<{
        totalCalls: number;
        inboundCalls: number;
        outboundCalls: number;
        totalDuration: number;
        averageDuration: number;
    }> {
        const calls = await this.callModel.findAll({
            where: { userId, projectId, status: 'completed' },
            attributes: [
                [this.callModel.sequelize!.fn('COUNT', this.callModel.sequelize!.col('id')), 'totalCalls'],
                [this.callModel.sequelize!.fn('SUM', this.callModel.sequelize!.col('duration')), 'totalDuration'],
                [this.callModel.sequelize!.fn('AVG', this.callModel.sequelize!.col('duration')), 'averageDuration']
            ],
            raw: true
        });

        const inbound = await this.callModel.count({
            where: { userId, projectId, direction: 'inbound', status: 'completed' }
        });

        const outbound = await this.callModel.count({
            where: { userId, projectId, direction: 'outbound', status: 'completed' }
        });

        const stats = calls[0] as any;

        return {
            totalCalls: Number.parseInt(stats.totalCalls) || 0,
            inboundCalls: inbound,
            outboundCalls: outbound,
            totalDuration: Number.parseInt(stats.totalDuration) || 0,
            averageDuration: Math.round(Number.parseFloat(stats.averageDuration) || 0)
        };
    }
}