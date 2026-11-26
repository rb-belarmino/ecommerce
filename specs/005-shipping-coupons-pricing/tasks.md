---

description: "Task list for Spec 005 — Frete (Melhor Envio + Correios) & Cupons"
---

# Tasks: Frete & Cupons (Spec 005)

**Input**: Design documents from `/specs/005-shipping-coupons-pricing/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/shipping-coupons-api.md`

**Tests**: Incluídos conforme Princípio III da Constitution.

---

## Phase 1: Setup

- [ ] T001 Create modular directory structure (`src/modules/shipping/{domain,ports,application,infrastructure}`, `src/modules/coupons/{domain,ports,application,infrastructure}`, `tests/unit/{shipping,coupons}`) per `plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T002 Add `CouponType` and `Coupon` (`Coupon.code`, `Coupon.type`, `Coupon.value`, `Coupon.minOrderCents`, `Coupon.maxUses`, `Coupon.usedCount`, `Coupon.startsAt`, `Coupon.expiresAt`, `Coupon.isActive`) to `prisma/schema.prisma` per `data-model.md` and update `prisma/seed.ts` with `BEMVINDO10` and `DESCONTO20`
- [ ] T003 [P] Define shipping domain entities, errors, Zod validators, and `package-calculator.ts` in `src/modules/shipping/domain/`
- [ ] T004 [P] Define shipping ports (`ShippingProviderPort`, `ShippingItemLookupPort`) in `src/modules/shipping/ports/`
- [ ] T005 [P] Define coupons domain entities, errors, Zod validators, `coupon-calculator.ts`, and `CouponRepositoryPort` in `src/modules/coupons/`

---

## Phase 3: User Story 1 - Frete Melhor Envio + Correios (Priority: P1) 🎯 MVP

- [ ] T006 [P] [US1] Write unit tests for `ShippingAggregator` (parallel quote, partial provider failure tolerance, service deduplication by lowest price, all-providers-fail error) and `package-calculator` in `tests/unit/shipping/shipping-aggregator.test.ts`
- [ ] T007 [US1] Implement `ShippingAggregator` in `src/modules/shipping/domain/shipping-aggregator.ts`
- [ ] T008 [P] [US1] Implement `MelhorEnvioAdapter`, `CorreiosAdapter`, `PrismaShippingItemLookupAdapter`, `shipping-container.ts`, and `http-error.ts` in `src/modules/shipping/infrastructure/`
- [ ] T009 [US1] Implement `QuoteShippingUseCase` in `src/modules/shipping/application/quote-shipping.use-case.ts` and `POST /api/shipping/quote` in `src/app/api/shipping/quote/route.ts`

---

## Phase 4: User Story 2 - Cupons de Desconto (Priority: P2)

- [ ] T010 [P] [US2] Write unit tests for `ValidateCouponUseCase` & `coupon-calculator` (percentage, fixed capped to subtotal, minOrderCents, expired, maxUses reached, case-insensitive) in `tests/unit/coupons/coupons-use-cases.test.ts`
- [ ] T011 [P] [US2] Implement `InMemoryCouponRepository`, `PrismaCouponRepository`, `coupons-container.ts`, and `http-error.ts` in `src/modules/coupons/infrastructure/`
- [ ] T012 [US2] Implement `ValidateCouponUseCase` in `src/modules/coupons/application/validate-coupon.use-case.ts` and `POST /api/coupons/validate` in `src/app/api/coupons/validate/route.ts`

---

## Phase 5: User Story 3 - Simulador Integrado em `/cart` (Priority: P3)

- [ ] T013 [US3] Integrate shipping CEP quote selector and coupon code input/summary (`Subtotal + Frete - Desconto = Total`) into `src/app/(storefront)/cart/cart-view.tsx`

---

## Phase 6: Polish & Verification

- [ ] T014 Update `.env.example` with `SHIPPING_ORIGIN_CEP`, `MELHOR_ENVIO_TOKEN`, `CORREIOS_API_TOKEN`
- [ ] T015 Run `npx prisma generate`, `npm run typecheck`, `npm run lint`, and `npm test`
- [ ] T016 Run Neon migration (`npx prisma migrate dev --name add_coupons`) and `npm run db:seed` validating `quickstart.md`
