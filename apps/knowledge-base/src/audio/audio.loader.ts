import { nodewhisper } from 'nodejs-whisper';
import { Document } from '@langchain/core/documents';
import { Logger } from '@nestjs/common';
import { validateFileType } from '../utils/file-validator';
import { exec } from 'child_process';
import { enforceCharacterLimit } from '../documents/document.loader';

const logger = new Logger('WhisperTranscriber');

/**
 * Transcribes an audio file using Whisper and returns LangChain documents.
 *
 * @param audioPath - Local path to audio file
 * @param model - Whisper model to use (default is "base")
 * @returns LangChain-compatible documents array
 */

export async function transcribeWithWhisper(
    audioPath: string,
    characterLimit: number | null,
    model = 'base.en'
) {
    if (!audioPath) {
        logger.error('audioPath is required but was not provided');
        throw new Error('audioPath is required');
    }

    logger.log(`Received audio path: ${audioPath}`);

    const result = await nodewhisper(audioPath, {
        modelName: model,
        whisperOptions: {
            outputInText: true
        }
    });

    logger.log(`Transcription completed: ${audioPath}`);

    const doc = new Document({
        pageContent: result,
        metadata: {
            source: audioPath,
            model: `whisper-${model}`
        }
    });

    // Pass as array + character limit
    const limitedDocs = enforceCharacterLimit([doc], characterLimit);

    // Always return the limited docs
    return limitedDocs;
}

export async function audio2Text(audioPath: string, characterLimit: number) {
    validateFileType(audioPath, 'audio');
    return await transcribeWithWhisper(audioPath, characterLimit);
}
