---

description: "Task list for Spec 006 — Checkout Híbrido & Ciclo de Pedido"
---

# Tasks: Checkout Híbrido & Ciclo de Pedido (Spec 006)

**Input**: Design documents from `/specs/006-checkout-order-lifecycle/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/orders-api.md`

**Tests**: Incluídos conforme Princípio III da Constitution.

---

## Phase 1: Setup

- [ ] T001 Create modular directory structure (`src/modules/orders/{domain,ports,application,infrastructure}`, `tests/unit/orders`) per `plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T002 Add `OrderStatus`, `Order` (`Order.orderNumber`, `Order.guestAccessToken`, `Order.status`, `Order.subtotalCents`, `Order.shippingCents`, `Order.discountCents`, `Order.totalCents`), and `OrderItem` (`OrderItem.sku`, `OrderItem.unitPriceCents`, `OrderItem.quantity`) to `prisma/schema.prisma` per `data-model.md`
- [ ] T003 [P] Define domain entities, errors, Zod validators, and `order-state-machine.ts` in `src/modules/orders/domain/`
- [ ] T004 [P] Define `OrderRepositoryPort` and `order-integrations.port.ts` in `src/modules/orders/ports/`
- [ ] T005 [P] Implement `InMemoryOrderRepository` in `src/modules/orders/infrastructure/in-memory-order.repository.ts`
- [ ] T006 Implement `PrismaOrderRepository`, `order-integrations.adapter.ts`, `guest-order-cookie.ts`, `orders-container.ts`, and `http-error.ts` in `src/modules/orders/infrastructure/`

---

## Phase 3: User Story 1 & 2 - Checkout Híbrido, Snapshot & Máquina de Estados (Priority: P1/P2) 🎯 MVP

- [ ] T007 [P] [US1] Write unit tests for `PlaceOrderUseCase` (guest & authenticated, immutable snapshot, stock compensation on error, atomic coupon increment), `TransitionOrderStatusUseCase` (valid/invalid transitions + stock release/refund), and `ClaimGuestOrderAccountUseCase` in `tests/unit/orders/orders-use-cases.test.ts`
- [ ] T008 [US1] Implement `PlaceOrderUseCase` in `src/modules/orders/application/place-order.use-case.ts`
- [ ] T009 [US2] Implement `TransitionOrderStatusUseCase` in `src/modules/orders/application/transition-order-status.use-case.ts`
- [ ] T010 [P] [US1] Implement `POST /api/checkout` in `src/app/api/checkout/route.ts` and `POST /api/orders/[orderNumber]/transition` in `src/app/api/orders/[orderNumber]/transition/route.ts`
- [ ] T011 [US1] Build `/checkout` page and `CheckoutView` (`src/app/(storefront)/checkout/{page.tsx,checkout-view.tsx}`) and link "Finalizar Compra" from `src/app/(storefront)/cart/cart-view.tsx`

---

## Phase 4: User Story 3 - Confirmação Pós-Compra, Convite 1-Clique & Histórico (Priority: P3)

- [ ] T012 [P] [US3] Implement `GetOrderUseCase`, `ListCustomerOrdersUseCase`, and `ClaimGuestOrderAccountUseCase` in `src/modules/orders/application/`
- [ ] T013 [P] [US3] Implement `GET /api/orders`, `GET /api/orders/[orderNumber]`, and `POST /api/orders/[orderNumber]/claim-account` Route Handlers in `src/app/api/orders/`
- [ ] T014 [US3] Build `/orders/[orderNumber]` page (`OrderDetailView` with 1-click guest account creation card) in `src/app/(storefront)/orders/[orderNumber]/`
- [ ] T015 [US3] Add customer order history section to `/account` (`src/app/(storefront)/account/{page.tsx,account-view.tsx}`)

---

## Phase 5: Polish & Verification

- [ ] T016 Run `npx prisma generate`, `npm run typecheck`, `npm run lint`, and `npm test`
- [ ] T017 Run Neon migration (`npx prisma migrate dev --name add_orders`) validating `quickstart.md`
