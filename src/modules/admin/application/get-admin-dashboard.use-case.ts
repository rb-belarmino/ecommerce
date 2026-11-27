import type { AdminDashboardSummary } from '../domain/entities';
import type { AdminDashboardPort } from '../ports/admin-dashboard.port';

export const DEFAULT_LOW_STOCK_THRESHOLD = 5;

export class GetAdminDashboardUseCase {
  constructor(private readonly dashboardPort: AdminDashboardPort) {}

  async execute(lowStockThreshold = DEFAULT_LOW_STOCK_THRESHOLD): Promise<AdminDashboardSummary> {
    return this.dashboardPort.getSummary(lowStockThreshold);
  }
}
