// encryption.service.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class EncryptionService {
    private readonly algorithm = 'aes-256-cbc';
    private readonly secretKey: Buffer;
    private readonly ivLength = 16;

    constructor(private readonly configService: ConfigService) {
        // Get key from ENV instead of hardcoding
        const keyHex = this.configService.get<string>('ENCRYPTION_KEY');
        if (!keyHex) {
            throw new Error(
                'ENCRYPTION_KEY is not set in environment variables'
            );
        }
        this.secretKey = Buffer.from(keyHex, 'hex');
    }

    encrypt(text: string): string {
        if (!text) return text;
        const iv = crypto.randomBytes(this.ivLength);
        const cipher = crypto.createCipheriv(
            this.algorithm,
            this.secretKey,
            iv
        );
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        return `${iv.toString('hex')}:${encrypted}`;
    }

    decrypt(encryptedText: string): string {
        if (!encryptedText) return encryptedText;
        const [ivHex, encrypted] = encryptedText.split(':');
        const iv = Buffer.from(ivHex, 'hex');
        const decipher = crypto.createDecipheriv(
            this.algorithm,
            this.secretKey,
            iv
        );
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    }
}
