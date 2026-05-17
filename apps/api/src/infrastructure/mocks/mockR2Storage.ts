import { promises as fs } from 'fs';
import path from 'path';
import type { R2Storage } from '../storage/r2Storage.js';
import { config } from '../../config.js';

const UPLOADS_DIR = path.resolve(process.cwd(), '.mock-uploads');

const ensureUploadsDir = async (): Promise<void> => {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
};

export const createMockR2Storage = (): R2Storage => {
    const baseUrl = config.api.baseUrl;

    return {
        async getSignedUploadUrl(key, _mimeType, _expiresIn) {
            await ensureUploadsDir();
            return `${baseUrl}/dev/uploads/${key}`;
        },

        async getSignedDownloadUrl(key, _expiresIn) {
            return `${baseUrl}/dev/uploads/${key}`;
        },

        async putObject(key, body, _mimeType) {
            await ensureUploadsDir();
            const filePath = path.join(UPLOADS_DIR, key.replace(/\//g, '_'));
            await fs.writeFile(filePath, body);
        },

        async deleteObject(key) {
            const filePath = path.join(UPLOADS_DIR, key.replace(/\//g, '_'));
            await fs.rm(filePath, { force: true });
        },

        getPublicUrl(key) {
            return `${baseUrl}/dev/uploads/${key}`;
        }
    };
};
