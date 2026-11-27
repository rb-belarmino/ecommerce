---

description: "Task list for Spec 009 — Busca, SEO, Avaliações & Observabilidade"
---

# Tasks: Busca, SEO, Avaliações & Observabilidade (Spec 009)

**Input**: Design documents from `/specs/009-search-seo-reviews/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/search-reviews-health-api.md`

**Tests**: Incluídos conforme Princípio III da Constitution.

---

## Phase 1: Setup

- [ ] T001 Create `src/modules/reviews/{domain,ports,application,infrastructure}` and `tests/unit/search-reviews-observability` directories per `plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [ ] T002 Add `ProductReview` model (`rating`, `title`, `comment`, `isVerifiedPurchase`, `isApproved`, `@@unique([productId, userId])`) to `prisma/schema.prisma` per `data-model.md`
- [ ] T003 [P] Implement structured JSON logger with sensitive-field redaction in `src/shared/infrastructure/logger.ts`
- [ ] T004 [P] Define `ProductReview`, `ProductRatingSummary`, `ReviewError`, and `createReviewSchema` / `moderateReviewSchema` in `src/modules/reviews/domain/`
- [ ] T005 [P] Define `ReviewRepositoryPort` and `VerifiedPurchasePort` in `src/modules/reviews/ports/`
- [ ] T006 [P] Implement `InMemoryReviewRepository` in `src/modules/reviews/infrastructure/in-memory-review.repository.ts`
- [ ] T007 Implement `PrismaReviewRepository`, `OrderModuleVerifiedPurchaseAdapter`, `reviews-container.ts`, and `http-error.ts` in `src/modules/reviews/infrastructure/`

**Checkpoint**: Foundation ready — user stories can proceed.

---

## Phase 3: User Story 1 - Busca de Produtos na Vitrine (Priority: P1) 🎯 MVP

**Goal**: Busca textual (`?q=`) e ordenação (`?sort=newest|price_asc|price_desc`) integradas à vitrine `/` e filtros existentes.
**Independent Test**: Buscar por título ou SKU em `ListProductsUseCase` e verificar apenas produtos `ACTIVE` ordenados corretamente.

- [ ] T008 [P] [US1] Extend `ListProductsFilter`, `PrismaCatalogRepository.listActiveProducts`, `InMemoryCatalogRepository.listActiveProducts`, and `cached-catalog.ts` with `query?: string` and `sort?: 'newest' | 'price_asc' | 'price_desc'` in `src/modules/catalog/`
- [ ] T009 [US1] Add storefront header search bar (`/?q=...`) and sort selector (`?sort=`) in `src/app/(storefront)/layout.tsx`, `src/app/(storefront)/page.tsx`, and `src/app/(storefront)/_components/catalog-filters.tsx`

---

## Phase 4: User Story 2 - Avaliações de Clientes & Moderação (Priority: P2)

**Goal**: Permitir que clientes autenticados enviem avaliações (1 por produto, com selo de compra verificada) e administradores moderem em `/admin/reviews`.
**Independent Test**: Criar avaliação, bloquear duplicata, verificar cálculo da média apenas sobre aprovadas e alternar `isApproved` via admin.

- [ ] T010 [P] [US2] Implement `CreateReviewUseCase`, `ListProductReviewsUseCase`, `ListAdminReviewsUseCase`, and `ModerateReviewUseCase` in `src/modules/reviews/application/`
- [ ] T011 [US2] Implement `GET/POST /api/products/[slug]/reviews` (`src/app/api/products/[slug]/reviews/route.ts`), `GET /api/admin/reviews` (`src/app/api/admin/reviews/route.ts`), and `PATCH /api/admin/reviews/[reviewId]` (`src/app/api/admin/reviews/[reviewId]/route.ts`)
- [ ] T012 [US2] Add product reviews summary, list, and submission form in `src/app/(storefront)/products/[slug]/page.tsx` (`product-reviews.tsx`), and add moderation page `src/app/(admin)/admin/reviews/page.tsx` + sidebar link in `src/app/(admin)/admin/layout.tsx`

---

## Phase 5: User Story 3 - SEO Dinâmico, Sitemap & Dados Estruturados (Priority: P3)

**Goal**: Metadados dinâmicos, `Product` JSON-LD, `sitemap.xml` e `robots.txt`.
**Independent Test**: Validar saída de `sitemap.ts`, `robots.ts` e `generateMetadata` + JSON-LD em `/products/[slug]`.

- [ ] T013 [P] [US3] Implement `src/app/robots.ts` and `src/app/sitemap.ts` plus dynamic `generateMetadata` and `Product` JSON-LD in `src/app/(storefront)/page.tsx`, `src/app/(storefront)/categories/[slug]/page.tsx`, and `src/app/(storefront)/products/[slug]/page.tsx`

---

## Phase 6: User Story 4 - Observabilidade, Healthcheck & Testes (Priority: P4)

**Goal**: Endpoint `/api/health`, logs estruturados e cobertura unitária de toda a Spec 009.
**Independent Test**: Testar `GET /api/health` e rodar suíte completa de testes unitários da Spec 009.

- [ ] T014 [P] [US4] Implement `GET /api/health` in `src/app/api/health/route.ts` and wire structured logger into critical routes (payments webhook, checkout, admin errors)
- [ ] T015 [US4] Write unit tests for search/sort, reviews/verified-purchase/moderation, and logger secret redaction in `tests/unit/search-reviews-observability/spec009.test.ts`

---

## Phase 7: Polish & Verification

- [ ] T016 Run `npx prisma generate && rm -rf .next/types && npx next typegen && npm run typecheck && npm run lint && npm test`
- [ ] T017 Run Neon migration (`npx prisma migrate dev --name add_product_reviews`) validating `quickstart.md`
