import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';

export const CART_SESSION_COOKIE = 'cart_session';
const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;

export async function getCartSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(CART_SESSION_COOKIE)?.value ?? null;
}

export function attachCartSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(CART_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: THIRTY_DAYS_SECONDS,
    secure: process.env.NODE_ENV === 'production',
  });
}
