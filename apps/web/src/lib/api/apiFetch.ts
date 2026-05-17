import { cookies } from 'next/headers';

export const apiFetch = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const cookieHeader = (await cookies()).toString();

    const tokenRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/token`, {
        headers: { cookie: cookieHeader }
    });
    const token = tokenRes.ok ? ((await tokenRes.json()) as { token: string }).token : undefined;

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}${path}`, {
        ...init,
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
