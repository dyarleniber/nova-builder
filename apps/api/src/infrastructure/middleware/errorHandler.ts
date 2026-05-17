import type { Request, Response, NextFunction } from 'express';
import type { Logger } from '../../types.js';

export const errorHandlerFactory = (logger: Logger) => {
    return (err: Error, req: Request, res: Response, _next: NextFunction): void => {
        logger.error('Unhandled error', { err: err.message, stack: err.stack, path: req.path });
        res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
    };
};
