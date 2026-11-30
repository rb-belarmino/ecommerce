---
description: "Task list for Spec 010 — CRUD Completo de Produtos no Painel Admin"
---

# Tasks: CRUD Completo de Produtos no Painel Admin (Spec 010)

**Input**: Design documents from `/specs/010-admin-products-crud/`  
**Prerequisites**: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/admin-products-api.md`

**Tests**: Incluídos conforme Princípio III da Constitution.

---

## Phase 1: Setup

- [X] T001 Install `@vercel/blob` dependency in `package.json` and add `BLOB_READ_WRITE_TOKEN=""` to `.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T002 [P] Update `imageInputSchema` in `src/modules/catalog/domain/validators.ts` per `data-model.md` (`imageInputSchema.url`) to accept `http(s)://...` URLs and relative paths starting with `/`
- [X] T003 [P] Define `ImageStoragePort` (`upload` and `delete`) in `src/modules/catalog/ports/image-storage.port.ts` per `data-model.md`

**Checkpoint**: Foundation ready — user story implementation can proceed.

---

## Phase 3: User Story 1 - Upload de Imagens com Vercel Blob & Fallback Local (Priority: P1) 🎯 MVP

**Goal**: Permitir upload seguro de imagens pelo painel admin usando `@vercel/blob` em produção (`BLOB_READ_WRITE_TOKEN`) e armazenamento local em desenvolvimento (`public/uploads/products/`), com limpeza *best-effort*.  
**Independent Test**: Enviar imagem válida (`jpeg`, `png`, `webp`, `svg`, ≤ 4 MB) para `POST /api/admin/uploads` como `ADMIN` e confirmar `201` com `{ url }`, além de `401`/`403` para não-admins e `400` para MIME/tamanho inválidos.

- [X] T004 [P] [US1] Implement `VercelBlobStorageAdapter` (`put`/`del`), `LocalImageStorageAdapter` (`writeFile`/`unlink`), and `createImageStorage()` factory in `src/modules/catalog/infrastructure/vercel-blob-image-storage.adapter.ts`, `src/modules/catalog/infrastructure/local-image-storage.adapter.ts`, and `src/modules/catalog/infrastructure/image-storage-factory.ts`
- [X] T005 [US1] Implement `POST /api/admin/uploads` in `src/app/api/admin/uploads/route.ts` per `contracts/admin-products-api.md` (MIME/4 MB size validation, `requireAdmin()`)
- [X] T006 [P] [US1] Add unit tests for `LocalImageStorageAdapter` and `imageInputSchema` relative path validation in `tests/unit/catalog/create-product.test.ts`

**Checkpoint**: Upload de imagens funcional e testável de forma independente.

---

## Phase 4: User Story 2 - Inclusão de Produtos Simples e Variáveis (Priority: P1)

**Goal**: Disponibilizar a tela `/admin/products/new` com suporte a produto simples, matriz cartesiana de variantes, estoque inicial, upload/URL de imagens e modais rápidos de categorias/atributos.  
**Independent Test**: Acessar `/admin/products/new`, criar categoria/atributo via modal, enviar imagem, gerar matriz de variantes, preencher preços/dimensões/estoque inicial e salvar, verificando o produto em `/admin/products` e `/products/[slug]`.

- [X] T007 [P] [US2] Harden `initialStock` integer (`>= 0`) validation in `src/app/api/admin/products/route.ts` per `contracts/admin-products-api.md`
- [X] T008 [P] [US2] Create `variant-matrix-builder.ts` in `src/app/(admin)/admin/products/new/variant-matrix-builder.ts` (slugify, SKU suggestion, Cartesian matrix preserving edits) and unit tests in `tests/unit/admin/variant-matrix-builder.test.ts`
- [X] T009 [P] [US2] Create `quick-taxonomy-modals.tsx` in `src/app/(admin)/admin/products/new/quick-taxonomy-modals.tsx` (`+ Nova categoria` via `POST /api/admin/categories` and `+ Novo atributo` via `POST /api/admin/attributes`)
- [X] T010 [US2] Create `src/app/(admin)/admin/products/new/product-create-form.tsx` and `src/app/(admin)/admin/products/new/page.tsx`

**Checkpoint**: Fluxo completo de criação de produtos operante e validável.

---

## Phase 5: User Story 3 - Edição, Imagens, Estoque e Deleção (Priority: P2)

**Goal**: Disponibilizar `/admin/products/[productId]` para editar dados do produto, gerenciar `defaultImages` (upload, remoção, ordenação e principal), editar variantes, ajustar estoque por variante e excluir produto com proteção contra reservas `ACTIVE` e limpeza *best-effort* de imagens gerenciadas.  
**Independent Test**: Abrir produto em `/admin/products/[productId]`, alterar preço e remover/adicionar imagem, ajustar estoque (+5 com motivo) e excluir produto de teste confirmando remoção na listagem, 404 na vitrine e limpeza do arquivo gerenciado.

- [X] T011 [P] [US3] Extend `adminProductUpdateSchema.defaultImages` (`src/modules/admin/domain/validators.ts`) and `UpdateProductInput` (`src/modules/catalog/ports/catalog-repository.port.ts`, `src/modules/catalog/infrastructure/prisma-catalog.repository.ts`, `src/modules/catalog/infrastructure/in-memory-catalog.repository.ts`) with `defaultImages` replacement per `data-model.md`
- [X] T012 [P] [US3] Add `hasActiveStockReservation` and `deleteProduct` to `CatalogRepositoryPort`, `PrismaCatalogRepository`, and `InMemoryCatalogRepository` per `data-model.md`
- [X] T013 [P] [US3] Create `DeleteProductUseCase` (collecting managed image URLs from both `defaultImages` and `variants[].images` before deletion) in `src/modules/catalog/application/delete-product.use-case.ts` and unit tests in `tests/unit/catalog/delete-product.test.ts`
- [X] T014 [US3] Update `src/app/api/admin/products/[productId]/route.ts` per `contracts/admin-products-api.md` (`PATCH` with best-effort cleanup of removed managed images + `DELETE` with `DeleteProductUseCase` and best-effort cleanup of all collected product and variant images)
- [X] T015 [US3] Create `src/app/(admin)/admin/products/[productId]/product-edit-form.tsx` and `src/app/(admin)/admin/products/[productId]/page.tsx` (edit product, manage `defaultImages`, edit variants, adjust stock per variant, delete with confirmation modal)

**Checkpoint**: CRUD completo de produtos operante.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T016 Run `npm run typecheck`, `npm run lint`, and `npm test` to verify all automated quality gates pass

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 2 (Foundational)** → **Phase 3 (US1)** → **Phase 4 (US2)** & **Phase 5 (US3)** (podem rodar em paralelo após US1) → **Phase 6 (Polish)**
- **Parallel Examples**:
  - Within US1: `T004` e `T006` após `T003`
  - Within US2: `T007`, `T008`, `T009` em paralelo antes de `T010`
  - Within US3: `T011`, `T012`, `T013` em paralelo antes de `T014` e `T015`

## Implementation Strategy

- **MVP First**: Entregar Setup + Foundational + US1 (`POST /api/admin/uploads`) + US2 (`/admin/products/new`) para destravar o cadastro de produtos no painel admin, seguido imediatamente por US3 (`/admin/products/[productId]` + `DELETE`).
