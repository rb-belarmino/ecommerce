import { NextResponse } from 'next/server';
import { clearAuthCookie } from '@/modules/customers/infrastructure/auth-session';

export async function POST() {
  const response = NextResponse.json({ data: { ok: true } });
  clearAuthCookie(response);
  return response;
}
