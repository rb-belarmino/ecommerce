---

description: "Task list for Spec 003 — Carrinho de Compras"
---

# Tasks: Carrinho de Compras (Spec 003)

**Input**: Design documents from `/specs/003-shopping-cart/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/cart-api.md`

**Tests**: Incluídos conforme Princípio III da Constitution.

---

## Phase 1: Setup

- [X] T001 Create modular directory structure (`src/modules/cart/{domain,ports,application,infrastructure}`, `tests/unit/cart`) per `plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T002 Add `Cart` (`Cart.sessionToken`, `Cart.customerId`, `Cart.status`) and `CartItem` (`CartItem.cartId`, `CartItem.variantId`, `CartItem.quantity`) models to `prisma/schema.prisma` per `data-model.md`
- [X] T003 [P] Define pure domain entities, errors, and Zod validators in `src/modules/cart/domain/entities.ts`, `src/modules/cart/domain/errors.ts`, and `src/modules/cart/domain/validators.ts`
- [X] T004 [P] Define `CartRepositoryPort` and `CartVariantLookupPort` in `src/modules/cart/ports/`
- [X] T005 [P] Implement `InMemoryCartRepository` in `src/modules/cart/infrastructure/in-memory-cart.repository.ts`
- [X] T006 Implement `PrismaCartRepository` and `PrismaCartVariantLookupAdapter` in `src/modules/cart/infrastructure/`
- [X] T007 [P] Implement `cart-session.ts` (HTTP-only cookie helper), `cart-container.ts`, and `http-error.ts` in `src/modules/cart/infrastructure/`

---

## Phase 3: User Story 1 & 2 - Carrinho, Estoque em Tempo Real & Storefront UI (Priority: P1/P2) 🎯 MVP

- [X] T008 [P] [US1] Write unit tests for `cart-calculator`, add/update/remove, stock cap validation, unavailable items exclusion, and `MergeCartsUseCase` stock-capping in `tests/unit/cart/cart-use-cases.test.ts`
- [X] T009 [US1] Implement pure `hydrateAndCalculateCart` in `src/modules/cart/domain/cart-calculator.ts`
- [X] T010 [US1] Implement `GetCartUseCase`, `AddToCartUseCase`, `UpdateCartItemUseCase`, and `RemoveCartItemUseCase` in `src/modules/cart/application/`
- [X] T011 [P] [US1] Implement `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/[variantId]`, and `DELETE /api/cart/items/[variantId]` Route Handlers in `src/app/api/cart/`
- [X] T012 [P] [US1] Build `CartProvider` and `CartBadge` in `src/app/(storefront)/_components/cart-provider.tsx` and `cart-badge.tsx`, wiring into `src/app/layout.tsx`
- [X] T013 [US1] Wire "Adicionar ao Carrinho" button in `src/app/(storefront)/produto/[slug]/variant-selector.tsx` with confirmation banner and "Ver carrinho" shortcut
- [X] T014 [US1] Build `/carrinho` page and interactive `CartView` in `src/app/(storefront)/carrinho/page.tsx` and `cart-view.tsx`

---

## Phase 4: User Story 3 - Mesclagem de Carrinho no Login (Priority: P3)

- [X] T015 [US3] Implement `MergeCartsUseCase` (capping merged quantities to available stock) in `src/modules/cart/application/merge-carts.use-case.ts` and `POST /api/cart/merge` in `src/app/api/cart/merge/route.ts`

---

## Phase 5: Polish & Verification

- [X] T016 Run `npx prisma generate`, `npm run typecheck`, `npm run lint`, and `npm test`
- [ ] T017 Run Neon migration (`npx prisma migrate dev --name add_cart`) validating `quickstart.md`
