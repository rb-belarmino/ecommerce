import type { AdminDashboardSummary } from '../domain/entities';

export interface AdminDashboardPort {
  getSummary(lowStockThreshold: number): Promise<AdminDashboardSummary>;
}
