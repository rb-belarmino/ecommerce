import { NextResponse } from 'next/server';
import { requireAdmin } from '@/modules/admin/infrastructure/admin-auth';
import { getAdminDashboardUseCase } from '@/modules/admin/infrastructure/admin-container';
import { handleAdminApiError } from '@/modules/admin/infrastructure/http-error';

export async function GET() {
  try {
    await requireAdmin();
    const summary = await getAdminDashboardUseCase().execute();
    return NextResponse.json(summary);
  } catch (error) {
    return handleAdminApiError(error);
  }
}
