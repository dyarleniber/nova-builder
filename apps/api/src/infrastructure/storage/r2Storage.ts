import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Config } from '../../types.js';

export interface R2Storage {
    getSignedUploadUrl(key: string, mimeType: string, expiresIn?: number): Promise<string>;
    getSignedDownloadUrl(key: string, expiresIn?: number): Promise<string>;
    putObject(key: string, body: Buffer, mimeType: string): Promise<void>;
    deleteObject(key: string): Promise<void>;
    getPublicUrl(key: string): string;
}

export const createR2Storage = (config: Config['storage']): R2Storage => {
    const client = new S3Client({
        region: 'auto',
        endpoint: config.r2Endpoint,
        forcePathStyle: true,
        credentials: {
            accessKeyId: config.r2AccessKeyId,
            secretAccessKey: config.r2SecretAccessKey
        }
    });

    return {
        async getSignedUploadUrl(key, mimeType, expiresIn = 3600) {
            const cmd = new PutObjectCommand({
                Bucket: config.r2BucketName,
                Key: key,
                ContentType: mimeType
            });
            return getSignedUrl(client, cmd, { expiresIn });
        },

        async getSignedDownloadUrl(_key, _expiresIn = 3600) {
            return this.getPublicUrl(_key);
        },

        async putObject(key, body, mimeType) {
            const cmd = new PutObjectCommand({
                Bucket: config.r2BucketName,
                Key: key,
                Body: body,
                ContentType: mimeType
            });
            await client.send(cmd);
        },

        async deleteObject(key) {
            const cmd = new DeleteObjectCommand({ Bucket: config.r2BucketName, Key: key });
            await client.send(cmd);
        },

        getPublicUrl(key) {
            return `${config.r2PublicUrl}/${key}`;
        }
    };
};
