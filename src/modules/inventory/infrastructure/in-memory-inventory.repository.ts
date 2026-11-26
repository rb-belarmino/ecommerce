import {
  computeStockDerived,
  type StockItem,
  type StockMovement,
  type StockReservation,
  type StockReservationItem,
} from '../domain/entities';
import { InventoryError } from '../domain/errors';
import type {
  AdjustStockRepoInput,
  InventoryRepositoryPort,
  StockMutationResult,
} from '../ports/inventory-repository.port';

interface RawStock {
  id: string;
  variantId: string;
  onHand: number;
  reserved: number;
  lowStockThreshold: number | null;
  updatedAt: Date;
}

export class InMemoryInventoryRepository implements InventoryRepositoryPort {
  private stocks = new Map<string, RawStock>();
  private reservations = new Map<string, StockReservation>();
  private movements: StockMovement[] = [];
  private seq = 1;

  private nextId(prefix: string): string {
    return `${prefix}_${this.seq++}`;
  }

  private toStockItem(variantId: string, raw?: RawStock): StockItem {
    const onHand = raw?.onHand ?? 0;
    const reserved = raw?.reserved ?? 0;
    const lowStockThreshold = raw?.lowStockThreshold ?? null;
    const { available, isLowStock } = computeStockDerived(
      onHand,
      reserved,
      lowStockThreshold,
    );
    return {
      id: raw?.id ?? `uninit_${variantId}`,
      variantId,
      onHand,
      reserved,
      available,
      lowStockThreshold,
      isLowStock,
      updatedAt: raw?.updatedAt ?? new Date(0),
    };
  }

  private releaseExpiredForVariants(variantIds?: Set<string>): string[] {
    const now = new Date();
    const crossed: string[] = [];

    for (const res of this.reservations.values()) {
      if (res.status !== 'ACTIVE' || res.expiresAt > now) continue;
      if (variantIds && !res.items.some((i) => variantIds.has(i.variantId))) continue;

      res.status = 'EXPIRED';
      for (const item of res.items) {
        const stock = this.stocks.get(item.variantId);
        if (!stock) continue;
        const prevAvail = stock.onHand - stock.reserved;
        stock.reserved = Math.max(0, stock.reserved - item.quantity);
        stock.updatedAt = now;
        const nextAvail = stock.onHand - stock.reserved;
        if ((prevAvail > 0) !== (nextAvail > 0)) crossed.push(item.variantId);

        this.movements.push({
          id: this.nextId('mov'),
          variantId: item.variantId,
          type: 'RELEASE',
          quantityDelta: item.quantity,
          balanceAfter: stock.onHand,
          reason: `Expiração automática da reserva ${res.referenceId}`,
          referenceId: res.referenceId,
          createdAt: now,
        });
      }
    }

    return crossed;
  }

  seedStock(variantId: string, onHand: number, lowStockThreshold: number | null = null): void {
    this.stocks.set(variantId, {
      id: this.nextId('stk'),
      variantId,
      onHand,
      reserved: 0,
      lowStockThreshold,
      updatedAt: new Date(),
    });
  }

  async getStockByVariantId(variantId: string): Promise<{
    stock: StockItem;
    movements: StockMovement[];
  }> {
    this.releaseExpiredForVariants(new Set([variantId]));
    const stock = this.toStockItem(variantId, this.stocks.get(variantId));
    const movements = this.movements
      .filter((m) => m.variantId === variantId)
      .reverse()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { stock, movements };
  }

  async getStockMapByVariantIds(variantIds: string[]): Promise<Record<string, StockItem>> {
    this.releaseExpiredForVariants(new Set(variantIds));
    const result: Record<string, StockItem> = {};
    for (const id of variantIds) {
      result[id] = this.toStockItem(id, this.stocks.get(id));
    }
    return result;
  }

  async adjustStock(input: AdjustStockRepoInput): Promise<StockMutationResult<StockItem>> {
    this.releaseExpiredForVariants(new Set([input.variantId]));
    const existing = this.stocks.get(input.variantId) ?? {
      id: this.nextId('stk'),
      variantId: input.variantId,
      onHand: 0,
      reserved: 0,
      lowStockThreshold: null,
      updatedAt: new Date(),
    };

    const prevAvail = existing.onHand - existing.reserved;
    const nextOnHand = existing.onHand + input.quantityDelta;
    if (nextOnHand < existing.reserved || nextOnHand < 0) {
      throw new InventoryError(
        'INSUFFICIENT_STOCK',
        `Ajuste inválido: saldo físico (${nextOnHand}) não pode ser menor que o reservado (${existing.reserved}).`,
      );
    }

    existing.onHand = nextOnHand;
    if (input.lowStockThreshold !== undefined) {
      existing.lowStockThreshold = input.lowStockThreshold;
    }
    existing.updatedAt = new Date();
    this.stocks.set(input.variantId, existing);

    this.movements.push({
      id: this.nextId('mov'),
      variantId: input.variantId,
      type: input.type,
      quantityDelta: input.quantityDelta,
      balanceAfter: nextOnHand,
      reason: input.reason,
      referenceId: null,
      createdAt: new Date(),
    });

    const nextAvail = existing.onHand - existing.reserved;
    const crossed = (prevAvail > 0) !== (nextAvail > 0) ? [input.variantId] : [];
    return { data: this.toStockItem(input.variantId, existing), crossedAvailabilityVariantIds: crossed };
  }

  async reserveStock(input: {
    referenceId: string;
    items: StockReservationItem[];
    expiresAt: Date;
  }): Promise<StockMutationResult<{ reservation: StockReservation; created: boolean }>> {
    this.releaseExpiredForVariants(new Set(input.items.map((i) => i.variantId)));

    const existingRes = this.reservations.get(input.referenceId);
    if (existingRes) {
      if (existingRes.status === 'ACTIVE') {
        return {
          data: { reservation: existingRes, created: false },
          crossedAvailabilityVariantIds: [],
        };
      }
      throw new InventoryError(
        'CONFLICT',
        `Reserva ${input.referenceId} já existe com status ${existingRes.status}.`,
      );
    }

    // Valida todos os itens antes de mutar qualquer saldo (tudo-ou-nada)
    for (const item of input.items) {
      const stock = this.stocks.get(item.variantId);
      const avail = stock ? stock.onHand - stock.reserved : 0;
      if (avail < item.quantity) {
        throw new InventoryError(
          'INSUFFICIENT_STOCK',
          `Estoque insuficiente para variante ${item.variantId} (disponível: ${avail}, solicitado: ${item.quantity}).`,
        );
      }
    }

    const now = new Date();
    const crossed: string[] = [];
    for (const item of input.items) {
      const stock = this.stocks.get(item.variantId)!;
      const prevAvail = stock.onHand - stock.reserved;
      stock.reserved += item.quantity;
      stock.updatedAt = now;
      const nextAvail = stock.onHand - stock.reserved;
      if ((prevAvail > 0) !== (nextAvail > 0)) crossed.push(item.variantId);

      this.movements.push({
        id: this.nextId('mov'),
        variantId: item.variantId,
        type: 'RESERVE',
        quantityDelta: -item.quantity,
        balanceAfter: stock.onHand,
        reason: `Reserva temporária ${input.referenceId}`,
        referenceId: input.referenceId,
        createdAt: now,
      });
    }

    const reservation: StockReservation = {
      id: this.nextId('res'),
      referenceId: input.referenceId,
      status: 'ACTIVE',
      expiresAt: input.expiresAt,
      items: input.items,
      createdAt: now,
    };
    this.reservations.set(input.referenceId, reservation);

    return {
      data: { reservation, created: true },
      crossedAvailabilityVariantIds: crossed,
    };
  }

  async confirmReservation(referenceId: string): Promise<StockMutationResult<StockReservation>> {
    const res = this.reservations.get(referenceId);
    if (!res) {
      throw new InventoryError('NOT_FOUND', `Reserva não encontrada: ${referenceId}`);
    }
    if (res.status === 'CONFIRMED') {
      return { data: res, crossedAvailabilityVariantIds: [] };
    }
    if (res.status !== 'ACTIVE') {
      throw new InventoryError('CONFLICT', `Reserva ${referenceId} está ${res.status}.`);
    }

    const now = new Date();
    res.status = 'CONFIRMED';
    for (const item of res.items) {
      const stock = this.stocks.get(item.variantId)!;
      stock.onHand -= item.quantity;
      stock.reserved -= item.quantity;
      stock.updatedAt = now;

      this.movements.push({
        id: this.nextId('mov'),
        variantId: item.variantId,
        type: 'CONFIRM',
        quantityDelta: -item.quantity,
        balanceAfter: stock.onHand,
        reason: `Confirmação do pedido ${referenceId}`,
        referenceId,
        createdAt: now,
      });
    }
    return { data: res, crossedAvailabilityVariantIds: [] };
  }

  async releaseReservation(referenceId: string): Promise<StockMutationResult<StockReservation>> {
    const res = this.reservations.get(referenceId);
    if (!res) {
      throw new InventoryError('NOT_FOUND', `Reserva não encontrada: ${referenceId}`);
    }
    if (res.status === 'RELEASED' || res.status === 'EXPIRED') {
      return { data: res, crossedAvailabilityVariantIds: [] };
    }
    if (res.status !== 'ACTIVE') {
      throw new InventoryError('CONFLICT', `Reserva ${referenceId} já foi ${res.status}.`);
    }

    const now = new Date();
    const crossed: string[] = [];
    res.status = 'RELEASED';
    for (const item of res.items) {
      const stock = this.stocks.get(item.variantId)!;
      const prevAvail = stock.onHand - stock.reserved;
      stock.reserved = Math.max(0, stock.reserved - item.quantity);
      stock.updatedAt = now;
      const nextAvail = stock.onHand - stock.reserved;
      if ((prevAvail > 0) !== (nextAvail > 0)) crossed.push(item.variantId);

      this.movements.push({
        id: this.nextId('mov'),
        variantId: item.variantId,
        type: 'RELEASE',
        quantityDelta: item.quantity,
        balanceAfter: stock.onHand,
        reason: `Liberação da reserva ${referenceId}`,
        referenceId,
        createdAt: now,
      });
    }
    return { data: res, crossedAvailabilityVariantIds: crossed };
  }

  async refundReservation(
    referenceId: string,
    reason = 'Cancelamento de pedido confirmado',
  ): Promise<StockMutationResult<StockReservation>> {
    const res = this.reservations.get(referenceId);
    if (!res) {
      throw new InventoryError('NOT_FOUND', `Reserva não encontrada: ${referenceId}`);
    }
    if (res.status === 'RELEASED') {
      return { data: res, crossedAvailabilityVariantIds: [] };
    }
    if (res.status !== 'CONFIRMED') {
      throw new InventoryError(
        'CONFLICT',
        `Apenas reservas CONFIRMED podem ser estornadas (atual: ${res.status}).`,
      );
    }

    const now = new Date();
    const crossed: string[] = [];
    res.status = 'RELEASED';
    for (const item of res.items) {
      const stock = this.stocks.get(item.variantId)!;
      const prevAvail = stock.onHand - stock.reserved;
      stock.onHand += item.quantity;
      stock.updatedAt = now;
      const nextAvail = stock.onHand - stock.reserved;
      if ((prevAvail > 0) !== (nextAvail > 0)) crossed.push(item.variantId);

      this.movements.push({
        id: this.nextId('mov'),
        variantId: item.variantId,
        type: 'REFUND',
        quantityDelta: item.quantity,
        balanceAfter: stock.onHand,
        reason,
        referenceId,
        createdAt: now,
      });
    }
    return { data: res, crossedAvailabilityVariantIds: crossed };
  }

  async expireStaleReservations(): Promise<StockMutationResult<number>> {
    const now = new Date();
    let count = 0;
    const crossed = new Set<string>();
    for (const res of this.reservations.values()) {
      if (res.status === 'ACTIVE' && res.expiresAt <= now) {
        count++;
      }
    }
    for (const id of this.releaseExpiredForVariants()) {
      crossed.add(id);
    }
    return { data: count, crossedAvailabilityVariantIds: Array.from(crossed) };
  }
}
