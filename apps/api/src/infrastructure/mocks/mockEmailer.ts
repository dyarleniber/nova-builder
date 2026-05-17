import { logger } from '../../logger.js';

export const sendMagicLinkEmail = async ({ to, url }: { to: string; url: string }): Promise<void> => {
    console.log('DEV magic link — paste this URL into your browser to sign in', { to, url });
};

export const sendWelcomeEmail = async ({ to }: { to: string }): Promise<void> => {
    logger.info('DEV: welcome email suppressed', { to });
};
