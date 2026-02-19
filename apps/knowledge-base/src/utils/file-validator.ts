import * as path from 'path';

const allowedExtensions = {
    audio: ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.webm'],
    video: ['.mp4', '.mov', '.avi', '.mkv', '.webm'],
    image: ['.jpg', '.jpeg', '.png', '.bmp', '.gif', '.tiff', '.webp']
};

export function validateFileType(
    filePath: string,
    type: 'audio' | 'video' | 'image'
) {
    const ext = path.extname(filePath).toLowerCase();
    const allowed = allowedExtensions[type];

    if (!allowed.includes(ext)) {
        throw new Error(`Unsupported ${type} file type: ${ext}`);
    }
}
