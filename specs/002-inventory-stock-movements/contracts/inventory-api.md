# API Contracts: Gestão de Estoque & Movimentações (Spec 002)

**Feature**: `002-inventory-stock-movements` | **Date**: 2026-11-26

Todos os endpoints validam entrada com **Zod** e retornam `{ data }` ou `{ error: { code, message, details? } }`.

---

## 1. `GET /api/inventory/[variantId]`
Retorna o saldo atual (`onHand`, `reserved`, `available`, `lowStockThreshold`, `isLowStock`) e as últimas movimentações do SKU (liberando reservas expiradas do SKU antes da leitura).

## 2. `POST /api/inventory/[variantId]`
Registra movimentação manual (`INBOUND`, `OUTBOUND`, `ADJUSTMENT`) e/ou atualiza `lowStockThreshold`.
- **Body (Zod)**: `{ type: 'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT', quantityDelta: number, reason: string, lowStockThreshold?: number | null }`
- **Errors**: `400 VALIDATION_ERROR` (quantidade zero ou motivo curto), `409 INSUFFICIENT_STOCK` (tentativa de deixar `onHand < reserved` ou `< 0`).

## 3. `POST /api/inventory/reservations`
Cria (ou retorna idempotentemente por `referenceId`) uma reserva temporária multi-SKU.
- **Body (Zod)**: `{ referenceId: string, ttlSeconds?: number, items: Array<{ variantId: string, quantity: number }> }`
- **Response `201 Created` / `200 OK` (idempotente)**: `{ data: { id, referenceId, status: 'ACTIVE', expiresAt, items } }`
- **Errors**: `409 INSUFFICIENT_STOCK` (nenhum SKU é reservado se qualquer item falhar).

## 4. `POST /api/inventory/reservations/[referenceId]/confirm`
Converte reserva `ACTIVE` em baixa definitiva (`onHand -= qty`, `reserved -= qty`) de forma idempotente.

## 5. `POST /api/inventory/reservations/[referenceId]/release`
Libera reserva `ACTIVE` (`reserved -= qty`) de forma idempotente.

## 6. `POST /api/inventory/reservations/[referenceId]/refund`
Estorna estoque de pedido já confirmado (`onHand += qty`) registrando `StockMovement` tipo `REFUND`.

## 7. `POST /api/inventory/reservations/expire`
Libera em lote todas as reservas `ACTIVE` com `expiresAt <= now()`.
