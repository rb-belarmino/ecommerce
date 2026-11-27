import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';

export const GUEST_ORDER_COOKIE = 'guest_order_access';

export async function getGuestOrderTokenCookie(): Promise<string | null> {
  const store = await cookies();
  return store.get(GUEST_ORDER_COOKIE)?.value ?? null;
}

export function attachGuestOrderCookie(response: NextResponse, token: string): void {
  response.cookies.set(GUEST_ORDER_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === 'production',
  });
}
