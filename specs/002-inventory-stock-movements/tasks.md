---

description: "Task list for Spec 002 — Gestão de Estoque & Movimentações"
---

# Tasks: Gestão de Estoque & Movimentações (Spec 002)

**Input**: Design documents from `/specs/002-inventory-stock-movements/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/inventory-api.md`

**Tests**: Incluídos conforme o Princípio III da Constitution (testes unitários + concorrência simulada + integração).

---

## Phase 1: Setup (Shared Infrastructure)

- [ ] T001 Create modular directory structure (`src/modules/inventory/{domain,ports,application,infrastructure}`, `tests/{unit,integration}/inventory`) per `plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T002 Add `StockItem` (`StockItem.variantId`, `StockItem.onHand`, `StockItem.reserved`, `StockItem.lowStockThreshold`), `StockReservation` (`StockReservation.referenceId`, `StockReservation.status`, `StockReservation.expiresAt`), `StockReservationItem` (`StockReservationItem.quantity`), and `StockMovement` (`StockMovement.type`, `StockMovement.quantityDelta`, `StockMovement.balanceAfter`, `StockMovement.reason`) models to `prisma/schema.prisma` per `data-model.md`
- [ ] T003 [P] Define pure domain entities and typed inventory errors in `src/modules/inventory/domain/entities.ts` and `src/modules/inventory/domain/errors.ts`
- [ ] T004 [P] Define Zod input validators for stock adjustments, reservations, and TTL in `src/modules/inventory/domain/validators.ts` per `data-model.md` and `contracts/inventory-api.md`
- [ ] T005 [P] Define `InventoryRepositoryPort` and `CatalogCacheInvalidatorPort` in `src/modules/inventory/ports/inventory-repository.port.ts` and `src/modules/inventory/ports/cache-invalidator.port.ts`
- [ ] T006 [P] Implement `InMemoryInventoryRepository` (supporting atomic reservations, idempotency, expiration, and movements) in `src/modules/inventory/infrastructure/in-memory-inventory.repository.ts`
- [ ] T007 Implement `PrismaInventoryRepository` (using `prisma.$transaction`, sorted `variantId` locking, conditional `UPDATE`, and hybrid expiration) in `src/modules/inventory/infrastructure/prisma-inventory.repository.ts`
- [ ] T008 [P] Implement `NextCacheInvalidatorAdapter`, `inventory-container.ts`, and `http-error.ts` in `src/modules/inventory/infrastructure/`
- [ ] T009 Update `prisma/seed.ts` to seed initial `StockItem` balances (including low-stock and zero-stock variants)

**Checkpoint**: Fundação transacional de estoque pronta

---

## Phase 3: User Story 1 - Disponibilidade Real por SKU & Integração ao Catálogo (Priority: P1) 🎯 MVP

**Goal**: Conectar o saldo real de estoque ao Catálogo (Spec 001) via `VariantAvailabilityPort` e exibir `"Restam X unidades"` na PDP quando em estoque baixo.

### Tests for User Story 1

- [ ] T010 [P] [US1] Write unit tests for `InventoryAvailabilityAdapter` and `GetProductBySlugUseCase` (available, zero stock, uninitialized SKU, low stock threshold) in `tests/unit/inventory/inventory-availability.test.ts`

### Implementation for User Story 1

- [ ] T011 [US1] Extend `VariantAvailabilityPort` with optional batch `getAvailabilityDetails` in `src/modules/catalog/ports/variant-availability.port.ts` and implement `InventoryAvailabilityAdapter` in `src/modules/inventory/infrastructure/inventory-availability.adapter.ts`
- [ ] T012 [US1] Update `GetProductBySlugUseCase`, `ListProductsUseCase`, and `catalog-container.ts` to consume `InventoryAvailabilityAdapter` and expose `availableQuantity` / `isLowStock` per variant
- [ ] T013 [US1] Update `VariantSelector` in `src/app/(storefront)/produto/[slug]/variant-selector.tsx` to display `"Restam X unidades"` when `isLowStock` is true

---

## Phase 4: User Story 2 - Reservas Temporárias, Baixa Atômica & Estorno (Priority: P2)

**Goal**: Garantir reservas multi-SKU atômicas e idempotentes, confirmação, liberação por expiração híbrida e estorno em cancelamentos.

### Tests for User Story 2

- [ ] T014 [P] [US2] Write concurrency and atomicity tests (20 concurrent reservations for last unit, multi-SKU rollback, idempotent `referenceId`, hybrid expiration, confirm & refund) in `tests/integration/inventory/inventory-concurrency.test.ts`

### Implementation for User Story 2

- [ ] T015 [P] [US2] Implement `ReserveStockUseCase`, `ConfirmReservationUseCase`, `ReleaseReservationUseCase`, `RefundStockUseCase`, and `ExpireReservationsUseCase` (triggering cache invalidation when crossing `0 ↔ >0`) in `src/modules/inventory/application/`
- [ ] T016 [P] [US2] Implement `POST /api/inventory/reservations`, `POST /api/inventory/reservations/expire`, and `POST /api/inventory/reservations/[referenceId]/{confirm,release,refund}` Route Handlers in `src/app/api/inventory/reservations/`

---

## Phase 5: User Story 3 - Movimentações Auditáveis & Alertas de Estoque Baixo (Priority: P3)

**Goal**: Permitir entradas, saídas, ajustes manuais validados e consulta de extrato de movimentações por SKU.

### Tests for User Story 3

- [ ] T017 [P] [US3] Write unit tests for `AdjustStockUseCase` & `GetStockByVariantUseCase` (blocking negative adjustment below `reserved`, logging `StockMovement`, low stock flag) in `tests/unit/inventory/inventory-use-cases.test.ts`

### Implementation for User Story 3

- [ ] T018 [P] [US3] Implement `AdjustStockUseCase` (triggering cache invalidation when available stock crosses `0 ↔ >0`) and `GetStockByVariantUseCase` in `src/modules/inventory/application/`
- [ ] T019 [US3] Implement `GET /api/inventory/[variantId]` and `POST /api/inventory/[variantId]` Route Handlers in `src/app/api/inventory/[variantId]/route.ts`

---

## Phase 6: Polish & Verification

- [ ] T020 Run `npx prisma generate`, `npm run typecheck`, `npm run lint`, and `npm test` verifying all Spec 001 + Spec 002 tests pass
- [ ] T021 Run Neon migration (`npx prisma migrate dev --name add_inventory`) and `npm run db:seed` validating `quickstart.md`
