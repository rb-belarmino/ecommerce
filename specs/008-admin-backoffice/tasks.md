---

description: "Task list for Spec 008 — Painel Administrativo (/admin)"
---

# Tasks: Painel Administrativo (/admin) (Spec 008)

**Input**: Design documents from `/specs/008-admin-backoffice/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/admin-api.md`

**Tests**: Incluídos conforme Princípio III da Constitution.

---

## Phase 1: Setup

- [X] T001 Create `src/modules/admin/{domain,ports,application,infrastructure}` and `tests/unit/admin` directory structure per `plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T002 [P] Define `AdminDashboardSummary`, `LowStockVariantAlert`, `AdminError`, and Zod schemas (`adminOrderTransitionSchema`, `adminStockAdjustSchema`, `adminCouponCreateSchema`, `adminCouponUpdateSchema`, `adminProductUpdateSchema`) in `src/modules/admin/domain/` per `data-model.md`
- [X] T003 [P] Define `AdminDashboardPort` in `src/modules/admin/ports/admin-dashboard.port.ts`
- [X] T004 [P] Implement `InMemoryAdminDashboardAdapter` in `src/modules/admin/infrastructure/in-memory-admin-dashboard.adapter.ts`
- [X] T005 Implement `PrismaAdminDashboardAdapter`, `admin-auth.ts` (reusing `getSessionUser` and `requireAdmin`), `admin-container.ts`, and `http-error.ts` in `src/modules/admin/infrastructure/`

**Checkpoint**: Foundation ready — user story implementation can proceed.

---

## Phase 3: User Story 1 - Controle de Acesso Administrativo & Visão Geral (Priority: P1) 🎯 MVP

**Goal**: Garantir RBAC server-side em `/admin` e `/api/admin/*` e exibir o resumo operacional do painel.
**Independent Test**: Testar acesso sem sessão, com sessão `CUSTOMER` e com sessão `ADMIN`, validando redirecionamento/bloqueio e exibição das métricas.

- [X] T006 [P] [US1] Write unit tests for `GetAdminDashboardUseCase` and admin RBAC/use-case guards in `tests/unit/admin/admin-backoffice.test.ts`
- [X] T007 [US1] Implement `GetAdminDashboardUseCase` in `src/modules/admin/application/get-admin-dashboard.use-case.ts`
- [X] T008 [US1] Implement `GET /api/admin/dashboard` in `src/app/api/admin/dashboard/route.ts`
- [X] T009 [US1] Create `src/app/(admin)/admin/layout.tsx` (redirect unauthenticated to `/login?redirect=/admin`, render `403` access-denied screen for non-`ADMIN`, sidebar navigation in pt-BR) and `src/app/(admin)/admin/page.tsx` (KPIs + low-stock alerts)

**Checkpoint**: User Story 1 functional and independently testable.

---

## Phase 4: User Story 2 - Gestão de Catálogo & Ajustes de Estoque (Priority: P2)

**Goal**: Permitir listar, criar (com gerador de matriz de variantes), editar produtos/categorias/atributos e ajustar estoque manualmente com motivo auditável.
**Independent Test**: Criar produto variável pela UI `/admin/products/new`, editar preço/status em `/admin/products/[productId]` e ajustar estoque com motivo.

- [X] T010 [P] [US2] Extend `CatalogRepositoryPort`, `PrismaCatalogRepository`, and `InMemoryCatalogRepository` with `listAdminProducts`, `findAdminProductById`, and `updateProduct` (and `revalidateTag('catalog', 'max')` on mutations) in `src/modules/catalog/`
- [X] T011 [P] [US2] Implement `ListAdminProductsUseCase`, `GetAdminProductUseCase`, and `UpdateProductUseCase` in `src/modules/catalog/application/` and add unit tests in `tests/unit/admin/admin-backoffice.test.ts`
- [X] T012 [US2] Implement `GET/POST /api/admin/products` (`src/app/api/admin/products/route.ts`), `GET/PATCH /api/admin/products/[productId]` (`src/app/api/admin/products/[productId]/route.ts`), `POST /api/admin/categories` (`src/app/api/admin/categories/route.ts`), `POST /api/admin/attributes` (`src/app/api/admin/attributes/route.ts`), and `POST /api/admin/inventory/[variantId]/adjust` (`src/app/api/admin/inventory/[variantId]/adjust/route.ts`)
- [X] T013 [US2] Create catalog & stock admin pages: `src/app/(admin)/admin/products/page.tsx`, `src/app/(admin)/admin/products/new/page.tsx` (with automatic attribute combination matrix generator + inline SKU/price/dimensions/stock editing), and `src/app/(admin)/admin/products/[productId]/page.tsx` (edit product/variants + manual stock adjustment form)

**Checkpoint**: User Stories 1 and 2 functional and independently testable.

---

## Phase 5: User Story 3 - Gestão de Pedidos & Atendimento Logístico (Priority: P3)

**Goal**: Listar/filtrar pedidos, inspecionar detalhes e avançar status (`PAID` → `PROCESSING` → `SHIPPED` com rastreio → `DELIVERED`) ou cancelar com devolução de estoque e alerta de estorno quando pago.
**Independent Test**: Avançar um pedido `PAID` até `SHIPPED` com rastreio e testar cancelamento de pedido pago verificando devolução de estoque e `requiresManualRefund: true`.

- [X] T014 [P] [US3] Extend `OrderRepositoryPort`, `PrismaOrderRepository`, `InMemoryOrderRepository`, and `TransitionOrderStatusUseCase` with `listAdminOrders`, `findAdminOrderDetailByNumber`, and `requiresManualRefund` flag when cancelling orders with `APPROVED` payment in `src/modules/orders/`, plus unit tests in `tests/unit/admin/admin-backoffice.test.ts`
- [X] T015 [US3] Implement `GET /api/admin/orders` (`src/app/api/admin/orders/route.ts`), `GET /api/admin/orders/[orderNumber]` (`src/app/api/admin/orders/[orderNumber]/route.ts`), and `PATCH /api/admin/orders/[orderNumber]/status` (`src/app/api/admin/orders/[orderNumber]/status/route.ts`)
- [X] T016 [US3] Create `src/app/(admin)/admin/orders/page.tsx` (status filters + search) and `src/app/(admin)/admin/orders/[orderNumber]/page.tsx` (order details, tracking code input on `SHIPPED`, status actions, and Mercado Pago manual refund notice on paid cancellation)

**Checkpoint**: User Stories 1, 2, and 3 functional and independently testable.

---

## Phase 6: User Story 4 - Gestão de Cupons Promocionais (Priority: P4)

**Goal**: Listar, criar, editar e ativar/desativar cupons promocionais no painel `/admin/coupons`.
**Independent Test**: Criar cupom pelo painel, validar na API de cupons e desativar confirmando bloqueio imediato.

- [X] T017 [P] [US4] Extend `CouponRepositoryPort`, `PrismaCouponRepository`, and `InMemoryCouponRepository` with `listAll`, `findById`, `create`, and `update` in `src/modules/coupons/`, and add unit tests in `tests/unit/admin/admin-backoffice.test.ts`
- [X] T018 [US4] Implement `GET/POST /api/admin/coupons` (`src/app/api/admin/coupons/route.ts`), `PATCH /api/admin/coupons/[couponId]` (`src/app/api/admin/coupons/[couponId]/route.ts`), and `src/app/(admin)/admin/coupons/page.tsx`

---

## Phase 7: Polish & Verification

- [X] T019 Run `npx next typegen && npm run typecheck && npm run lint && npm test` and validate `specs/008-admin-backoffice/quickstart.md` scenarios

---

## Dependencies & Execution Order

- **Phase 1 (T001)** → **Phase 2 (T002–T005)** → **Phase 3..6 (US1..US4)** → **Phase 7 (T019)**.
- Within Phase 2: `T002`, `T003`, `T004` can run in parallel (`[P]`); `T005` follows.
- US1–US4 can be developed sequentially in priority order (P1 → P2 → P3 → P4) or in parallel after Phase 2.
