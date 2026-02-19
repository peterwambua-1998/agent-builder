import { transcribeWithWhisper } from '../audio/audio.loader';
import { validateFileType } from '../utils/file-validator';
import * as path from 'path';

export async function video2Text(videoPath: string, characterLimit: number) {
    validateFileType(videoPath, 'video');

    return transcribeWithWhisper(videoPath, characterLimit);
}
