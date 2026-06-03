import { Resend } from 'resend';
import { config } from '../../config.js';
import { logger } from '../../logger.js';

const resend = new Resend(process.env.RESEND_API_KEY);

export interface EmailTemplate {
    subject: string;
    html: string;
    text?: string;
}

export type TemplateName = 'magic-link' | 'welcome';

export interface SendTemplatedOptions {
    to: string;
    template: TemplateName;
    data: Record<string, string>;
}

const templates: Record<TemplateName, (data: Record<string, string>) => EmailTemplate> = {
    'magic-link': (data) => ({
        subject: 'Your Nova Builder sign-in link',
        html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
              <h2 style="color:#0E2A3A;margin-bottom:16px">Sign in to Nova Builder</h2>
              <p style="color:#4A4A4A;margin-bottom:24px">Click the button below to sign in. This link expires in 15 minutes.</p>
              <a href="${data.url}" style="display:inline-block;background:#0E2A3A;color:#F2EFEA;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:500">Sign in</a>
              <p style="color:#4A4A4A;margin-top:24px;font-size:14px">Or copy this link: ${data.url}</p>
            </div>
        `,
        text: `Sign in to Nova Builder\n\nClick this link to sign in: ${data.url}\n\nThis link expires in 15 minutes.`
    }),
    welcome: (_data) => ({
        subject: 'Welcome to Nova Builder',
        html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
              <h2 style="color:#0E2A3A;margin-bottom:16px">Welcome to Nova Builder</h2>
              <p style="color:#4A4A4A;margin-bottom:24px">Your account is ready. Let's set up your brand and start creating content.</p>
            </div>
        `,
        text: `Welcome to Nova Builder! Your account is ready.`
    })
};

export interface Emailer {
    sendTemplated: (opts: SendTemplatedOptions) => Promise<void>;
}

export const emailer: Emailer = {
    sendTemplated: async ({ to, template, data }) => {
        const { subject, html, text } = templates[template](data);
        await resend.emails.send({ from: config.email.from, to, subject, html, text });
    }
};

export const sendMagicLinkEmail = async ({ to, url }: { to: string; url: string }): Promise<void> => {
    if (config.email.transport === 'console') {
        logger.info('DEV magic link — paste this URL into your browser to sign in', { to, url });
        return;
    }
    await emailer.sendTemplated({ to, template: 'magic-link', data: { url } });
};

export const sendWelcomeEmail = async ({ to }: { to: string }): Promise<void> => {
    if (config.email.transport === 'console') {
        logger.info('DEV: welcome email suppressed', { to });
        return;
    }
    await emailer.sendTemplated({ to, template: 'welcome', data: {} });
};
