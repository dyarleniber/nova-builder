import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/sign-in', '/'];

export async function middleware(req: NextRequest): Promise<NextResponse> {
    const pathname = req.nextUrl.pathname;

    if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
        return NextResponse.next();
    }

    try {
        const session = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/get-session`, {
            headers: { cookie: req.headers.get('cookie') ?? '' }
        }).then((r) => (r.ok ? r.json() : null));

        if (!session) {
            return NextResponse.redirect(new URL('/sign-in', req.url));
        }
    } catch {
        return NextResponse.redirect(new URL('/sign-in', req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!_next|favicon|api/health).*)']
};
