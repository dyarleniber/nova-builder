import { createAuthClient } from 'better-auth/react';
import { magicLinkClient, jwtClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
    plugins: [magicLinkClient(), jwtClient()],
    fetchOptions: { credentials: 'include' }
});
