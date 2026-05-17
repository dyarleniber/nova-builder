import * as jose from 'jose';
import type { Request, Response, NextFunction } from 'express';
import { config } from '../../config.js';

const JWKS = jose.createRemoteJWKSet(new URL(`${config.api.baseUrl}/api/auth/jwks`));

export const requireAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const bearer = req.headers.authorization?.replace(/^Bearer\s+/, '');
    if (!bearer) {
        res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } });
        return;
    }
    try {
        const { payload } = await jose.jwtVerify(bearer, JWKS, { issuer: config.api.baseUrl });
        (req as Request & { userId: string }).userId = payload.sub as string;
        next();
    } catch {
        res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Invalid or expired token' } });
    }
};
