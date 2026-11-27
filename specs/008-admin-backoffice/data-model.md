# Data Model: Painel Administrativo (/admin)

> **Nota de Banco de Dados**: Todas as tabelas necessárias (`User`, `Product`, `ProductVariant`, `Category`, `Attribute`, `AttributeValue`, `StockItem`, `StockMovement`, `Order`, `OrderItem`, `PaymentTransaction`, `Coupon`) já existem em `prisma/schema.prisma`. Nenhuma alteração de schema ou nova migration é necessária para a Spec 008.

## Read Models & Domain DTOs

### 1. `AdminDashboardSummary`
Visão agregada retornada por `GetAdminDashboardUseCase`:
- `ordersByStatus`: contagem de pedidos por `OrderStatus` (`PENDING_PAYMENT`, `PAID`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`).
- `paidRevenueCents`: soma de `totalCents` dos pedidos com status em `['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED']`.
- `lowStockThreshold`: constante `5`.
- `lowStockVariants`: lista de variantes ativas com `availableQuantity <= 5` (ordenadas do menor saldo para o maior), contendo:
  - `variantId`, `sku`, `productId`, `productTitle`, `availableQuantity`, `reservedQuantity`.

### 2. `AdminOrderSummary` & `AdminOrderDetail`
Projeções administrativas para gestão de pedidos:
- `AdminOrderSummary`: `id`, `orderNumber`, `status`, `customerName`, `customerEmail`, `totalCents`, `trackingCode`, `createdAt`, `itemsCount`.
- `AdminOrderDetail`: estende o detalhe de pedido existente com `requiresManualRefund` (verdadeiro quando `status === 'CANCELLED'` e existe `PaymentTransaction` com status `APPROVED` sem `REFUNDED`).

### 3. `UpdateProductInput` & `AdminProductDetail`
- `UpdateProductInput`: `title?`, `description?`, `status?` (`DRAFT | ACTIVE | ARCHIVED`), `categoryId?`, e `variants?` (atualização de `priceCents`, `weightGrams`, `heightCm`, `widthCm`, `lengthCm`, `isActive` por `variantId`).
- Regras:
  - `slug` e `sku` únicos; alteração de variante não altera `OrderItem` históricos.

### 4. `CreateCouponInput` & `UpdateCouponInput`
- `CreateCouponInput`: `code` (normalizado uppercase/trim), `type` (`PERCENTAGE | FIXED`), `value` (`1..100` para percentual ou centavos > 0 para fixo), `minOrderCents?`, `maxUses?`, `expiresAt?`, `isActive?`.
- `UpdateCouponInput`: `type?`, `value?`, `minOrderCents?`, `maxUses?`, `expiresAt?`, `isActive?`.
