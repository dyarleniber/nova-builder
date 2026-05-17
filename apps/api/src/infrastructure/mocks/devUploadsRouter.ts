import { Router, type Request, type Response } from 'express';
import { promises as fs } from 'fs';
import path from 'path';

const UPLOADS_DIR = path.resolve(process.cwd(), '.mock-uploads');

const keyToPath = (key: string) => path.join(UPLOADS_DIR, key.replace(/\//g, '_'));

const ensureUploadsDir = async (): Promise<void> => {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
};

export const createDevUploadsRouter = (): Router => {
    const router = Router();

    router.put('/*splat', async (req: Request, res: Response) => {
        try {
            const key = (req.params as Record<string, string>).splat ?? req.path.slice(1);
            await ensureUploadsDir();
            const filePath = keyToPath(key);
            const dirPath = path.dirname(filePath);
            await fs.mkdir(dirPath, { recursive: true });

            const chunks: Buffer[] = [];
            for await (const chunk of req) {
                chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string));
            }
            await fs.writeFile(filePath, Buffer.concat(chunks));
            res.status(200).send('OK');
        } catch (err) {
            res.status(500).json({ error: String(err) });
        }
    });

    router.get('/*splat', async (req: Request, res: Response) => {
        try {
            const key = (req.params as Record<string, string>).splat ?? req.path.slice(1);
            const filePath = keyToPath(key);
            const data = await fs.readFile(filePath);
            res.status(200).send(data);
        } catch {
            res.status(404).json({ error: 'NOT_FOUND' });
        }
    });

    return router;
};
