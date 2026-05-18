export const apiFetch = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
    const isServer = typeof window === 'undefined';

    // Server Components run on the Next.js server and must explicitly forward the
    // incoming request's cookies to the API. In the browser, `credentials: 'include'`
    // makes the browser attach the session cookie automatically.
    let tokenInit: RequestInit;
    if (isServer) {
        const { cookies } = await import('next/headers');
        tokenInit = { headers: { cookie: (await cookies()).toString() } };
    } else {
        tokenInit = { credentials: 'include' };
    }

    const tokenRes = await fetch(`${baseUrl}/api/auth/token`, tokenInit);
    const token = tokenRes.ok ? ((await tokenRes.json()) as { token: string }).token : undefined;

    const response = await fetch(`${baseUrl}${path}`, {
        ...init,
        credentials: isServer ? init.credentials : (init.credentials ?? 'include'),
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...init.headers
        }
    });

    if (!response.ok) throw new Error(`API ${response.status}: ${path}`);
    if (response.status === 204 || response.headers.get('content-length') === '0') {
        return undefined as T;
    }
    return response.json() as Promise<T>;
};
