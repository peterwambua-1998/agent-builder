import * as fs from 'fs/promises';
import * as path from 'path';

export async function ensureUploadFolder(folderName: string = 'uploads') {
    const uploadsPath = path.join(process.cwd(), folderName);
    await fs.mkdir(uploadsPath, { recursive: true });
    return uploadsPath;
}
