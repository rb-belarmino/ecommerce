import type { AdminDashboardSummary } from '../domain/entities';
import type { AdminDashboardPort } from '../ports/admin-dashboard.port';

export class InMemoryAdminDashboardAdapter implements AdminDashboardPort {
  constructor(private readonly data: AdminDashboardSummary) {}

  async getSummary(lowStockThreshold: number): Promise<AdminDashboardSummary> {
    return {
      ...this.data,
      lowStockThreshold,
      lowStockVariants: this.data.lowStockVariants
        .filter((v) => v.availableQuantity <= lowStockThreshold)
        .sort((a, b) => a.availableQuantity - b.availableQuantity),
    };
  }
}
