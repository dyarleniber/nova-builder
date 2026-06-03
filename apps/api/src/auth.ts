import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { magicLink, jwt, bearer } from 'better-auth/plugins';
import { mongoClient } from './database.js';
import { sendMagicLinkEmail } from './infrastructure/email/resendClient.js';
import { config } from './config.js';

interface InitAuthDeps {
    bootstrapWorkspaceForUser: (userId: string, email: string) => Promise<void>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _auth: any = null;

export const initAuth = ({ bootstrapWorkspaceForUser }: InitAuthDeps): ReturnType<typeof betterAuth> => {
    _auth = betterAuth({
        secret: config.auth.secret,
        baseURL: config.api.baseUrl,
        trustedOrigins:
            config.server.nodeEnv !== 'production'
                ? (request?: Request) => {
                      // Augment configured origins with any localhost origin in dev/test so
                      // the magic-link redirect and API calls work regardless of port.
                      const base = [...config.web.trustedOrigins];
                      const origin = request?.headers.get('origin') ?? '';
                      if (/^https?:\/\/localhost(:\d+)?$/.test(origin) && !base.includes(origin)) {
                          base.push(origin);
                      }
                      return base;
                  }
                : config.web.trustedOrigins,
        database: mongodbAdapter(mongoClient().db(), { client: mongoClient() }),
        emailAndPassword: { enabled: false },
        user: {
            additionalFields: {
                locale: { type: 'string', required: false, defaultValue: 'en' },
                timezone: { type: 'string', required: false, defaultValue: 'UTC' },
                notificationPreferences: { type: 'string', required: false },
                lastSeenAt: { type: 'date', required: false }
            }
        },
        advanced: {
            crossSubDomainCookies: {
                enabled: Boolean(config.auth.cookieDomain),
                domain: config.auth.cookieDomain
            }
        },
        plugins: [
            magicLink({
                expiresIn: 60 * 15,
                sendMagicLink: async ({ email, url }) => {
                    await sendMagicLinkEmail({ to: email, url });
                }
            }),
            jwt({ jwt: { expirationTime: '15m', issuer: config.api.baseUrl } }),
            bearer()
        ],
        databaseHooks: {
            user: {
                create: {
                    after: async (user) => {
                        await bootstrapWorkspaceForUser(user.id, user.email);
                    }
                }
            }
        }
    });

    return _auth;
};

export const getAuth = (): ReturnType<typeof betterAuth> => {
    if (!_auth) throw new Error('Auth not initialized — call initAuth() first');
    return _auth as ReturnType<typeof betterAuth>;
};
