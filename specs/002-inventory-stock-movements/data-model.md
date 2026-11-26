# Data Model: Gestão de Estoque & Movimentações (Spec 002)

**Feature**: `002-inventory-stock-movements` | **Date**: 2026-11-26

## Diagrama de Entidades

```mermaid
erDiagram
    ProductVariant ||--o| StockItem : "has stock"
    ProductVariant ||--o{ StockMovement : "logs"
    StockReservation ||--|{ StockReservationItem : "reserves"
    ProductVariant ||--o{ StockReservationItem : "reserved in"
```

## Entidades e Regras

### 1. `StockItem`
- `id`: `String` (`@id @default(cuid())`)
- `variantId`: `String` (`@unique`, FK -> `ProductVariant`, `onDelete: Cascade`)
- `onHand`: `Int` (`>= 0`, default `0`)
- `reserved`: `Int` (`>= 0`, `<= onHand`, default `0`)
- `lowStockThreshold`: `Int?` (`>= 0`, opcional)
- `updatedAt`: `DateTime` (`@updatedAt`)
- Regra derivada: `available = onHand - reserved`; `isLowStock = lowStockThreshold !== null && available <= lowStockThreshold && available > 0`.

### 2. `StockReservation`
- `id`: `String` (`@id @default(cuid())`)
- `referenceId`: `String` (`@unique`, identificador do checkout/pedido)
- `status`: `Enum ReservationStatus (ACTIVE, CONFIRMED, RELEASED, EXPIRED)` (default `ACTIVE`)
- `expiresAt`: `DateTime`
- `createdAt`: `DateTime`, `updatedAt`: `DateTime`
- Índice: `@@index([status, expiresAt])`

### 3. `StockReservationItem`
- `id`: `String` (`@id @default(cuid())`)
- `reservationId`: `String` (FK -> `StockReservation`, `onDelete: Cascade`)
- `variantId`: `String` (FK -> `ProductVariant`, `onDelete: Cascade`)
- `quantity`: `Int` (`> 0`)
- Constraint: `@@unique([reservationId, variantId])`

### 4. `StockMovement`
- `id`: `String` (`@id @default(cuid())`)
- `variantId`: `String` (FK -> `ProductVariant`, `onDelete: Cascade`)
- `type`: `Enum StockMovementType (INBOUND, OUTBOUND, ADJUSTMENT, RESERVE, RELEASE, CONFIRM, REFUND)`
- `quantityDelta`: `Int` (positivo para entradas/estornos, negativo para saídas/baixas; para `RESERVE`/`RELEASE` registra o delta da reserva ou impacto informativo)
- `balanceAfter`: `Int` (`onHand` resultante após a operação)
- `reason`: `String` (obrigatório, min 3 chars)
- `referenceId`: `String?` (opcional, ex.: `order_123`)
- `createdAt`: `DateTime` (`@default(now())`)
- Índice: `@@index([variantId, createdAt])`
