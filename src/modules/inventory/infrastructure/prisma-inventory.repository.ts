import type { Prisma, PrismaClient } from '@prisma/client';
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

function mapStockItem(
  variantId: string,
  row?: {
    id: string;
    variantId: string;
    onHand: number;
    reserved: number;
    lowStockThreshold: number | null;
    updatedAt: Date;
  } | null,
): StockItem {
  const onHand = row?.onHand ?? 0;
  const reserved = row?.reserved ?? 0;
  const lowStockThreshold = row?.lowStockThreshold ?? null;
  const { available, isLowStock } = computeStockDerived(
    onHand,
    reserved,
    lowStockThreshold,
  );
  return {
    id: row?.id ?? `uninit_${variantId}`,
    variantId,
    onHand,
    reserved,
    available,
    lowStockThreshold,
    isLowStock,
    updatedAt: row?.updatedAt ?? new Date(0),
  };
}

export class PrismaInventoryRepository implements InventoryRepositoryPort {
  constructor(private readonly prisma: PrismaClient) {}

  private async expireStaleInTx(
    tx: Prisma.TransactionClient,
    filterVariantIds?: string[],
  ): Promise<{ count: number; crossed: string[] }> {
    const now = new Date();
    const stale = await tx.stockReservation.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { lte: now },
        ...(filterVariantIds && filterVariantIds.length > 0
          ? { items: { some: { variantId: { in: filterVariantIds } } } }
          : {}),
      },
      include: { items: true },
    });

    if (stale.length === 0) return { count: 0, crossed: [] };

    const crossed = new Set<string>();
    for (const res of stale) {
      const updated = await tx.stockReservation.updateMany({
        where: { id: res.id, status: 'ACTIVE' },
        data: { status: 'EXPIRED' },
      });
      if (updated.count === 0) continue;

      const sortedItems = [...res.items].sort((a, b) =>
        a.variantId.localeCompare(b.variantId),
      );
      for (const item of sortedItems) {
        const before = await tx.stockItem.findUnique({
          where: { variantId: item.variantId },
        });
        if (!before) continue;
        const prevAvail = before.onHand - before.reserved;
        const after = await tx.stockItem.update({
          where: { variantId: item.variantId },
          data: { reserved: Math.max(0, before.reserved - item.quantity) },
        });
        const nextAvail = after.onHand - after.reserved;
        if ((prevAvail > 0) !== (nextAvail > 0)) crossed.add(item.variantId);

        await tx.stockMovement.create({
          data: {
            variantId: item.variantId,
            type: 'RELEASE',
            quantityDelta: item.quantity,
            balanceAfter: after.onHand,
            reason: `Expiração automática da reserva ${res.referenceId}`,
            referenceId: res.referenceId,
          },
        });
      }
    }

    return { count: stale.length, crossed: Array.from(crossed) };
  }

  async getStockByVariantId(variantId: string): Promise<{
    stock: StockItem;
    movements: StockMovement[];
  }> {
    return this.prisma.$transaction(async (tx) => {
      await this.expireStaleInTx(tx, [variantId]);
      const [row, movements] = await Promise.all([
        tx.stockItem.findUnique({ where: { variantId } }),
        tx.stockMovement.findMany({
          where: { variantId },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
      ]);
      return {
        stock: mapStockItem(variantId, row),
        movements,
      };
    });
  }

  async getStockMapByVariantIds(variantIds: string[]): Promise<Record<string, StockItem>> {
    if (variantIds.length === 0) return {};
    return this.prisma.$transaction(async (tx) => {
      await this.expireStaleInTx(tx, variantIds);
      const rows = await tx.stockItem.findMany({
        where: { variantId: { in: variantIds } },
      });
      const byVariant = new Map(rows.map((r) => [r.variantId, r]));
      const result: Record<string, StockItem> = {};
      for (const id of variantIds) {
        result[id] = mapStockItem(id, byVariant.get(id));
      }
      return result;
    });
  }

  async adjustStock(input: AdjustStockRepoInput): Promise<StockMutationResult<StockItem>> {
    return this.prisma.$transaction(async (tx) => {
      await this.expireStaleInTx(tx, [input.variantId]);

      const variantExists = await tx.productVariant.findUnique({
        where: { id: input.variantId },
        select: { id: true },
      });
      if (!variantExists) {
        throw new InventoryError('NOT_FOUND', `Variante não encontrada: ${input.variantId}`);
      }

      const current = await tx.stockItem.upsert({
        where: { variantId: input.variantId },
        create: { variantId: input.variantId, onHand: 0, reserved: 0 },
        update: {},
      });

      const prevAvail = current.onHand - current.reserved;
      const nextOnHand = current.onHand + input.quantityDelta;
      if (nextOnHand < current.reserved || nextOnHand < 0) {
        throw new InventoryError(
          'INSUFFICIENT_STOCK',
          `Ajuste inválido: saldo físico (${nextOnHand}) não pode ser menor que o reservado (${current.reserved}).`,
        );
      }

      const updated = await tx.stockItem.update({
        where: { variantId: input.variantId },
        data: {
          onHand: nextOnHand,
          ...(input.lowStockThreshold !== undefined
            ? { lowStockThreshold: input.lowStockThreshold }
            : {}),
        },
      });

      await tx.stockMovement.create({
        data: {
          variantId: input.variantId,
          type: input.type,
          quantityDelta: input.quantityDelta,
          balanceAfter: updated.onHand,
          reason: input.reason,
        },
      });

      const nextAvail = updated.onHand - updated.reserved;
      const crossed = (prevAvail > 0) !== (nextAvail > 0) ? [input.variantId] : [];
      return {
        data: mapStockItem(input.variantId, updated),
        crossedAvailabilityVariantIds: crossed,
      };
    });
  }

  async reserveStock(input: {
    referenceId: string;
    items: StockReservationItem[];
    expiresAt: Date;
  }): Promise<StockMutationResult<{ reservation: StockReservation; created: boolean }>> {
    const sortedItems = [...input.items].sort((a, b) =>
      a.variantId.localeCompare(b.variantId),
    );
    const variantIds = sortedItems.map((i) => i.variantId);

    return this.prisma.$transaction(async (tx) => {
      await this.expireStaleInTx(tx, variantIds);

      const existing = await tx.stockReservation.findUnique({
        where: { referenceId: input.referenceId },
        include: { items: true },
      });

      if (existing) {
        if (existing.status === 'ACTIVE') {
          return {
            data: {
              reservation: {
                id: existing.id,
                referenceId: existing.referenceId,
                status: existing.status,
                expiresAt: existing.expiresAt,
                items: existing.items.map((i) => ({
                  variantId: i.variantId,
                  quantity: i.quantity,
                })),
                createdAt: existing.createdAt,
              },
              created: false,
            },
            crossedAvailabilityVariantIds: [],
          };
        }
        throw new InventoryError(
          'CONFLICT',
          `Reserva ${input.referenceId} já existe com status ${existing.status}.`,
        );
      }

      const crossed: string[] = [];
      for (const item of sortedItems) {
        // Atualização condicional atômica no PostgreSQL para evitar overselling
        const rowsAffected = await tx.$executeRaw`
          UPDATE "StockItem"
          SET "reserved" = "reserved" + ${item.quantity}, "updatedAt" = NOW()
          WHERE "variantId" = ${item.variantId}
            AND ("onHand" - "reserved") >= ${item.quantity}
        `;

        if (rowsAffected === 0) {
          throw new InventoryError(
            'INSUFFICIENT_STOCK',
            `Estoque insuficiente para variante ${item.variantId}.`,
          );
        }

        const updatedStock = await tx.stockItem.findUniqueOrThrow({
          where: { variantId: item.variantId },
        });
        const prevAvail = updatedStock.onHand - (updatedStock.reserved - item.quantity);
        const nextAvail = updatedStock.onHand - updatedStock.reserved;
        if ((prevAvail > 0) !== (nextAvail > 0)) crossed.push(item.variantId);

        await tx.stockMovement.create({
          data: {
            variantId: item.variantId,
            type: 'RESERVE',
            quantityDelta: -item.quantity,
            balanceAfter: updatedStock.onHand,
            reason: `Reserva temporária ${input.referenceId}`,
            referenceId: input.referenceId,
          },
        });
      }

      const createdRes = await tx.stockReservation.create({
        data: {
          referenceId: input.referenceId,
          status: 'ACTIVE',
          expiresAt: input.expiresAt,
          items: {
            create: sortedItems.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            })),
          },
        },
        include: { items: true },
      });

      return {
        data: {
          reservation: {
            id: createdRes.id,
            referenceId: createdRes.referenceId,
            status: createdRes.status,
            expiresAt: createdRes.expiresAt,
            items: createdRes.items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            })),
            createdAt: createdRes.createdAt,
          },
          created: true,
        },
        crossedAvailabilityVariantIds: crossed,
      };
    });
  }

  async confirmReservation(referenceId: string): Promise<StockMutationResult<StockReservation>> {
    return this.prisma.$transaction(async (tx) => {
      const res = await tx.stockReservation.findUnique({
        where: { referenceId },
        include: { items: true },
      });
      if (!res) {
        throw new InventoryError('NOT_FOUND', `Reserva não encontrada: ${referenceId}`);
      }
      if (res.status === 'CONFIRMED') {
        return {
          data: {
            id: res.id,
            referenceId: res.referenceId,
            status: res.status,
            expiresAt: res.expiresAt,
            items: res.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
            createdAt: res.createdAt,
          },
          crossedAvailabilityVariantIds: [],
        };
      }
      if (res.status !== 'ACTIVE') {
        throw new InventoryError('CONFLICT', `Reserva ${referenceId} está ${res.status}.`);
      }

      const updatedRes = await tx.stockReservation.update({
        where: { id: res.id },
        data: { status: 'CONFIRMED' },
        include: { items: true },
      });

      const sortedItems = [...res.items].sort((a, b) =>
        a.variantId.localeCompare(b.variantId),
      );
      for (const item of sortedItems) {
        const updatedStock = await tx.stockItem.update({
          where: { variantId: item.variantId },
          data: {
            onHand: { decrement: item.quantity },
            reserved: { decrement: item.quantity },
          },
        });
        await tx.stockMovement.create({
          data: {
            variantId: item.variantId,
            type: 'CONFIRM',
            quantityDelta: -item.quantity,
            balanceAfter: updatedStock.onHand,
            reason: `Confirmação do pedido ${referenceId}`,
            referenceId,
          },
        });
      }

      return {
        data: {
          id: updatedRes.id,
          referenceId: updatedRes.referenceId,
          status: updatedRes.status,
          expiresAt: updatedRes.expiresAt,
          items: updatedRes.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          createdAt: updatedRes.createdAt,
        },
        crossedAvailabilityVariantIds: [],
      };
    });
  }

  async releaseReservation(referenceId: string): Promise<StockMutationResult<StockReservation>> {
    return this.prisma.$transaction(async (tx) => {
      const res = await tx.stockReservation.findUnique({
        where: { referenceId },
        include: { items: true },
      });
      if (!res) {
        throw new InventoryError('NOT_FOUND', `Reserva não encontrada: ${referenceId}`);
      }
      if (res.status === 'RELEASED' || res.status === 'EXPIRED') {
        return {
          data: {
            id: res.id,
            referenceId: res.referenceId,
            status: res.status,
            expiresAt: res.expiresAt,
            items: res.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
            createdAt: res.createdAt,
          },
          crossedAvailabilityVariantIds: [],
        };
      }
      if (res.status !== 'ACTIVE') {
        throw new InventoryError('CONFLICT', `Reserva ${referenceId} já foi ${res.status}.`);
      }

      const updatedRes = await tx.stockReservation.update({
        where: { id: res.id },
        data: { status: 'RELEASED' },
        include: { items: true },
      });

      const crossed: string[] = [];
      const sortedItems = [...res.items].sort((a, b) =>
        a.variantId.localeCompare(b.variantId),
      );
      for (const item of sortedItems) {
        const before = await tx.stockItem.findUniqueOrThrow({
          where: { variantId: item.variantId },
        });
        const prevAvail = before.onHand - before.reserved;
        const after = await tx.stockItem.update({
          where: { variantId: item.variantId },
          data: { reserved: Math.max(0, before.reserved - item.quantity) },
        });
        const nextAvail = after.onHand - after.reserved;
        if ((prevAvail > 0) !== (nextAvail > 0)) crossed.push(item.variantId);

        await tx.stockMovement.create({
          data: {
            variantId: item.variantId,
            type: 'RELEASE',
            quantityDelta: item.quantity,
            balanceAfter: after.onHand,
            reason: `Liberação da reserva ${referenceId}`,
            referenceId,
          },
        });
      }

      return {
        data: {
          id: updatedRes.id,
          referenceId: updatedRes.referenceId,
          status: updatedRes.status,
          expiresAt: updatedRes.expiresAt,
          items: updatedRes.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          createdAt: updatedRes.createdAt,
        },
        crossedAvailabilityVariantIds: crossed,
      };
    });
  }

  async refundReservation(
    referenceId: string,
    reason = 'Cancelamento de pedido confirmado',
  ): Promise<StockMutationResult<StockReservation>> {
    return this.prisma.$transaction(async (tx) => {
      const res = await tx.stockReservation.findUnique({
        where: { referenceId },
        include: { items: true },
      });
      if (!res) {
        throw new InventoryError('NOT_FOUND', `Reserva não encontrada: ${referenceId}`);
      }
      if (res.status === 'RELEASED') {
        return {
          data: {
            id: res.id,
            referenceId: res.referenceId,
            status: res.status,
            expiresAt: res.expiresAt,
            items: res.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
            createdAt: res.createdAt,
          },
          crossedAvailabilityVariantIds: [],
        };
      }
      if (res.status !== 'CONFIRMED') {
        throw new InventoryError(
          'CONFLICT',
          `Apenas reservas CONFIRMED podem ser estornadas (atual: ${res.status}).`,
        );
      }

      const updatedRes = await tx.stockReservation.update({
        where: { id: res.id },
        data: { status: 'RELEASED' },
        include: { items: true },
      });

      const crossed: string[] = [];
      const sortedItems = [...res.items].sort((a, b) =>
        a.variantId.localeCompare(b.variantId),
      );
      for (const item of sortedItems) {
        const before = await tx.stockItem.findUniqueOrThrow({
          where: { variantId: item.variantId },
        });
        const prevAvail = before.onHand - before.reserved;
        const after = await tx.stockItem.update({
          where: { variantId: item.variantId },
          data: { onHand: { increment: item.quantity } },
        });
        const nextAvail = after.onHand - after.reserved;
        if ((prevAvail > 0) !== (nextAvail > 0)) crossed.push(item.variantId);

        await tx.stockMovement.create({
          data: {
            variantId: item.variantId,
            type: 'REFUND',
            quantityDelta: item.quantity,
            balanceAfter: after.onHand,
            reason,
            referenceId,
          },
        });
      }

      return {
        data: {
          id: updatedRes.id,
          referenceId: updatedRes.referenceId,
          status: updatedRes.status,
          expiresAt: updatedRes.expiresAt,
          items: updatedRes.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          createdAt: updatedRes.createdAt,
        },
        crossedAvailabilityVariantIds: crossed,
      };
    });
  }

  async expireStaleReservations(): Promise<StockMutationResult<number>> {
    return this.prisma.$transaction(async (tx) => {
      const { count, crossed } = await this.expireStaleInTx(tx);
      return { data: count, crossedAvailabilityVariantIds: crossed };
    });
  }
}
