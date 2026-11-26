import type { StockReservation } from '../domain/entities';
import type { InventoryRepositoryPort } from '../ports/inventory-repository.port';

export class ConfirmReservationUseCase {
  constructor(private readonly repository: InventoryRepositoryPort) {}

  async execute(referenceId: string): Promise<StockReservation> {
    const result = await this.repository.confirmReservation(referenceId);
    return result.data;
  }
}
