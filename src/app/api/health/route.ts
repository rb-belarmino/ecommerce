import { NextResponse } from 'next/server';
import { logger } from '@/shared/infrastructure/logger';
import { prisma } from '@/shared/infrastructure/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const timestamp = new Date().toISOString();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: 'ok',
        database: 'up',
        timestamp,
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error('healthcheck.database_down', { error });
    return NextResponse.json(
      {
        status: 'degraded',
        database: 'down',
        timestamp,
      },
      { status: 503 },
    );
  }
}
