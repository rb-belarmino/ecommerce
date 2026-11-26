---

description: "Task list for Spec 001 — Catálogo & Produtos Variáveis"
---

# Tasks: Catálogo & Produtos Variáveis (Spec 001)

**Input**: Design documents from `/specs/001-catalog-variable-products/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/catalog-api.md`

**Tests**: Incluídos conforme o Princípio III da Constitution (testes unitários de domínio + testes de integração de casos de uso/API).

**Organization**: Tarefas agrupadas por fase fundacional e por User Story (`US1`, `US2`, `US3`) para entrega incremental e testável.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependências incompletas)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialização do projeto Next.js + TypeScript strict + Prisma + Vitest

- [ ] T001 Initialize Next.js App Router project with TypeScript (`strict: true`), Tailwind CSS, Zod, and Prisma dependencies in `package.json` and `tsconfig.json`
- [ ] T002 [P] Configure Vitest test runner and TypeScript path aliases (`@/`) in `vitest.config.ts`
- [ ] T003 [P] Configure ESLint, `.env.example` (`DATABASE_URL`, `DIRECT_URL`), and `.gitignore` at repository root
- [ ] T004 [P] Create modular directory structure (`src/modules/catalog/{domain,ports,application,infrastructure}`, `src/shared/{infrastructure,utils}`, `tests/{unit,integration}/catalog`) per `plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema Prisma (Neon), entidades de domínio, portas, repositórios e seed inicial

**⚠️ CRITICAL**: Nenhuma User Story pode iniciar antes da conclusão desta fase

- [ ] T005 Define Prisma schema for PostgreSQL (Neon) in `prisma/schema.prisma` implementing `Category` (`Category.name`, `Category.slug`, `Category.parentId`, `Category.isActive`), `Attribute` (`Attribute.slug`, `Attribute.displayType`), `AttributeValue` (`AttributeValue.slug`, `AttributeValue.colorHex`, `onDelete: Restrict`), `Product` (`Product.slug`, `Product.status`), `ProductVariant` (`ProductVariant.sku`, `ProductVariant.combinationKey`, `ProductVariant.priceCents`, `ProductVariant.promoPriceCents`, `ProductVariant.weightGrams`, `ProductVariant.heightCm`, `ProductVariant.widthCm`, `ProductVariant.lengthCm`, `ProductVariant.isActive`), `ProductVariantAttributeValue`, and `ProductImage` (`ProductImage.sortOrder`, `ProductImage.isPrimary`) per `data-model.md`
- [ ] T006 Configure Prisma Client singleton for Neon in `src/shared/infrastructure/prisma.ts` and money formatting/cents helpers in `src/shared/utils/money.ts`
- [ ] T007 [P] Define pure domain entities and typed domain errors in `src/modules/catalog/domain/entities.ts` and `src/modules/catalog/domain/errors.ts`
- [ ] T008 [P] Define module ports (`CatalogRepositoryPort` and `VariantAvailabilityPort`) in `src/modules/catalog/ports/catalog-repository.port.ts` and `src/modules/catalog/ports/variant-availability.port.ts`
- [ ] T009 [P] Implement `ActiveStatusAvailabilityAdapter` in `src/modules/catalog/infrastructure/active-status-availability.adapter.ts` and `InMemoryCatalogRepository` in `src/modules/catalog/infrastructure/in-memory-catalog.repository.ts`
- [ ] T010 Implement `PrismaCatalogRepository` in `src/modules/catalog/infrastructure/prisma-catalog.repository.ts` mapping Prisma records to domain entities and enforcing `AttributeValue` deletion restriction
- [ ] T011 Create initial database seed with categories, attributes (Cor, Tamanho), variable products, simple product, and unavailable product in `prisma/seed.ts`

**Checkpoint**: Fundação pronta — User Stories podem ser implementadas

---

## Phase 3: User Story 1 - Visualizar Produto Variável e Selecionar Variações (Priority: P1) 🎯 MVP

**Goal**: Permitir que o comprador abra a PDP, visualize o estado inicial correto, selecione atributos dinamicamente (com acessibilidade via teclado/ARIA) e veja SKU, preço, imagens (com fallback) e disponibilidade reais da variante.

**Independent Test**: Acessar `/produto/[slug]` de um produto variável com 2 atributos e alternar seleções, validando atualização de preço, SKU, imagem e bloqueio de combinações inativas; validar também produto de variante única (auto-selecionado) e produto sem variantes ativas (botão desabilitado).

### Tests for User Story 1

- [ ] T012 [P] [US1] Write unit tests for `variant-matrix` (combinationKey generation, partial selection, unavailable combinations, priceSummary FROM vs SINGLE, image fallback, single-variant auto-select) in `tests/unit/catalog/variant-matrix.test.ts`

### Implementation for User Story 1

- [ ] T013 [US1] Implement pure domain logic for variant matrix resolution, partial selection compatibility, `priceSummary`, `autoSelectVariantId`, and image fallback in `src/modules/catalog/domain/variant-matrix.ts`
- [ ] T014 [US1] Implement `GetProductBySlugUseCase` in `src/modules/catalog/application/get-product-by-slug.use-case.ts`
- [ ] T015 [US1] Implement `GET /api/catalog/products/[slug]` Route Handler with standardized `{ data }` / `404 NOT_FOUND` responses in `src/app/api/catalog/products/[slug]/route.ts` per `contracts/catalog-api.md`
- [ ] T016 [US1] Build accessible `VariantSelector` client component (keyboard navigable, `aria-label` on `COLOR_SWATCH`, `aria-pressed`, `aria-disabled` on unavailable combinations) and `ProductGallery` with parent fallback in `src/app/(storefront)/produto/[slug]/variant-selector.tsx`
- [ ] T017 [US1] Build Product Detail Page (PDP) in `src/app/(storefront)/produto/[slug]/page.tsx` displaying title, price summary, gallery, `VariantSelector`, SKU badge, and disabled buy CTA when unselected or unavailable

**Checkpoint**: US1 funcional e testável de forma independente (MVP da Spec 001)

---

## Phase 4: User Story 2 - Navegar por Categorias e Filtrar Produtos por Atributos (Priority: P2)

**Goal**: Permitir navegação na vitrine principal e por categoria (incluindo subcategorias) com filtros por atributos das variantes ativas, paginação e cards exibindo `"A partir de R$ X"` ou badge `"Indisponível"`.

**Independent Test**: Acessar `/` e `/categoria/[slug]`, aplicar filtro de atributo (ex.: `Cor = Azul`) e confirmar que apenas produtos ativos compatíveis permanecem listados com preço resumido correto.

### Tests for User Story 2

- [ ] T018 [P] [US2] Write integration/use-case tests for catalog listing, category hierarchy filtering, attribute value filtering, pagination, and unavailable product badge in `tests/integration/catalog/list-products.test.ts`

### Implementation for User Story 2

- [ ] T019 [US2] Implement `ListProductsUseCase`, `ListCategoriesUseCase`, and `ListAttributesUseCase` in `src/modules/catalog/application/list-products.use-case.ts`
- [ ] T020 [P] [US2] Implement `GET /api/catalog/products` Route Handler with Zod query validation in `src/app/api/catalog/products/route.ts` per `contracts/catalog-api.md`
- [ ] T021 [P] [US2] Implement `GET /api/catalog/categories` and `GET /api/catalog/attributes` Route Handlers in `src/app/api/catalog/categories/route.ts` and `src/app/api/catalog/attributes/route.ts`
- [ ] T022 [P] [US2] Build reusable `ProductCard` (showing primary image, `"A partir de R$ X"` / `"R$ X"`, and `"Indisponível"` badge) and `CatalogFilters` components in `src/app/(storefront)/_components/product-card.tsx` and `src/app/(storefront)/_components/catalog-filters.tsx`
- [ ] T023 [US2] Build Storefront Home (`src/app/(storefront)/page.tsx`) and Category Listing (`src/app/(storefront)/categoria/[slug]/page.tsx`) pages

**Checkpoint**: US1 e US2 funcionais na vitrine completa

---

## Phase 5: User Story 3 - Estruturar Produto Pai, Atributos e Matriz de Variantes no Catálogo (Priority: P3)

**Goal**: Permitir criação validada e atômica de categorias, atributos/valores e produtos pai com variantes/SKUs, garantindo unicidade de `slug`, `sku`, `combinationKey` e validação de preços/dimensões.

**Independent Test**: Invocar `CreateProductUseCase` e `POST /api/catalog/products` validando criação atômica e rejeição (`400`/`409`) para SKU duplicado, combinação duplicada ou `promoPriceCents >= priceCents`.

### Tests for User Story 3

- [ ] T024 [P] [US3] Write unit tests for `CreateProductUseCase` (duplicate SKU, duplicate attribute combination, invalid promo price, invalid dimensions) in `tests/unit/catalog/create-product.test.ts`
- [ ] T025 [P] [US3] Write integration tests for `POST /api/catalog/products`, `POST /api/catalog/categories`, and `POST /api/catalog/attributes` in `tests/integration/catalog/catalog-api.test.ts`

### Implementation for User Story 3

- [ ] T026 [US3] Implement Zod input schemas in `src/modules/catalog/domain/validators.ts` enforcing constraints from `data-model.md` (`Category.slug`, `Attribute.slug`, `Attribute.displayType`, `AttributeValue.slug`, `AttributeValue.colorHex`, `Product.slug`, `Product.status`, `ProductVariant.sku`, `ProductVariant.priceCents`, `ProductVariant.promoPriceCents`, `ProductVariant.weightGrams`, `ProductVariant.heightCm`, `ProductVariant.widthCm`, `ProductVariant.lengthCm`)
- [ ] T027 [P] [US3] Implement `CreateCategoryUseCase` and `CreateAttributeUseCase` in `src/modules/catalog/application/create-category.use-case.ts` and `src/modules/catalog/application/create-attribute.use-case.ts`
- [ ] T028 [US3] Implement `CreateProductUseCase` (computing `ProductVariant.combinationKey` and persisting atomically) in `src/modules/catalog/application/create-product.use-case.ts`
- [ ] T029 [P] [US3] Add `POST` handlers with standardized `400`/`409` error mapping in `src/app/api/catalog/products/route.ts`, `src/app/api/catalog/categories/route.ts`, and `src/app/api/catalog/attributes/route.ts`

**Checkpoint**: Todas as User Stories da Spec 001 completas e testadas

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verificação final de qualidade, tipos e cenários do `quickstart.md`

- [ ] T030 Run `npx tsc --noEmit`, `npm run lint`, and `npm test` verifying 100% pass across all unit and integration tests
- [ ] T031 Validate end-to-end scenarios in `specs/001-catalog-variable-products/quickstart.md` and generate Prisma migration if database is connected

---

## Dependencies & Execution Order

- **Setup (Phase 1)**: T001–T004 → sem dependências prévias
- **Foundational (Phase 2)**: T005–T011 → bloqueia US1, US2 e US3
- **User Stories (Phase 3–5)**:
  - **US1 (P1)**: Depende apenas da Phase 2 (MVP imediato)
  - **US2 (P2)**: Depende da Phase 2 (reaproveita `variant-matrix.ts` de US1 para `priceSummary`)
  - **US3 (P3)**: Depende da Phase 2 (independente de UI de US1/US2)
- **Polish (Phase 6)**: Depende de US1, US2 e US3 concluídas

### Parallel Opportunities

- Phase 1: `T002`, `T003`, `T004` em paralelo após `T001`
- Phase 2: `T007`, `T008`, `T009` em paralelo após `T005`–`T006`
- US2: `T020`, `T021`, `T022` em paralelo após `T019`
- US3: `T024`, `T025` em paralelo; `T027`, `T029` em paralelo após `T026`

## Implementation Strategy

- **MVP First**: Concluir Phase 1 + Phase 2 + Phase 3 (`US1`) já entrega uma PDP funcional para produtos variáveis.
- **Incremental Delivery**: Adicionar `US2` (vitrine + filtros), depois `US3` (escrita/API atômica de catálogo) e finalizar com Phase 6.
