import { prisma } from '@/shared/infrastructure/prisma';
import { GetAdminDashboardUseCase } from '../application/get-admin-dashboard.use-case';
import { PrismaAdminDashboardAdapter } from './prisma-admin-dashboard.adapter';

export function getAdminDashboardUseCase() {
  return new GetAdminDashboardUseCase(new PrismaAdminDashboardAdapter(prisma));
}
