# Implementation Plan: Spec 010 — CRUD Completo de Produtos no Painel Admin

**Branch**: `010-admin-products-crud` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

## Summary

Implementar o CRUD completo de produtos no painel administrativo (`/admin/products/new` e `/admin/products/[productId]`), incluindo upload e limpeza *best-effort* de imagens via `ImageStoragePort` (`VercelBlobStorageAdapter` com `@vercel/blob` + fallback `LocalImageStorageAdapter`), geração de matriz de variantes, modais rápidos de categorias/atributos, edição de `defaultImages` e exclusão protegida (`DELETE /api/admin/products/[productId]`).

## Technical Context

- **Framework**: Next.js 15 App Router (Server Components + Client Forms)
- **Validation**: Zod (`src/modules/catalog/domain/validators.ts`, `src/modules/admin/domain/validators.ts`)
- **Storage**: `@vercel/blob` (`BLOB_READ_WRITE_TOKEN`) + fallback local em `public/uploads/products/`
- **Architecture**: Hexagonal (Ports & Adapters) nos módulos `catalog`, `inventory` e `admin`
- **Testing**: Vitest (`tests/unit/catalog/`, `tests/unit/admin/`)

## Constitution Check

| Princípio | Status | Justificativa |
| :--- | :--- | :--- |
| **I. Modular & Ports and Adapters** | PASS | `ImageStoragePort` isola `@vercel/blob` e `fs/promises` da camada de aplicação/domínio. |
| **II. Integridade Transacional & Snapshot** | PASS | `updateProduct` e `deleteProduct` usam `prisma.$transaction`; `deleteProduct` bloqueia exclusão com reserva `ACTIVE` (`409`); `OrderItem` usa snapshot imutável. |
| **III. Testes & Qualidade por Spec** | PASS | Testes unitários previstos para `variant-matrix-builder`, `delete-product.use-case`, `imageInputSchema` e adaptadores de storage. |
| **IV. Segurança & Validação** | PASS | Todos os endpoints admin usam `requireAdmin()` e validação Zod estrita (`imageInputSchema`, `adminProductUpdateSchema`, MIME/tamanho no upload). |
| **V. Incremental Spec-a-Spec & Idioma** | PASS | Código/rotas/identificadores em inglês; textos e mensagens de erro na UI em pt-BR. |

## Project Structure

```text
src/
├── modules/
│   ├── admin/domain/
│   │   └── validators.ts                        # [MODIFY] defaultImages em adminProductUpdateSchema
│   └── catalog/
│       ├── ports/
│       │   ├── image-storage.port.ts            # [NEW] upload + delete(url)
│       │   └── catalog-repository.port.ts       # [MODIFY] deleteProduct + hasActiveStockReservation + defaultImages em UpdateProductInput
│       ├── infrastructure/
│       │   ├── vercel-blob-image-storage.adapter.ts # [NEW] @vercel/blob put/del
│       │   ├── local-image-storage.adapter.ts   # [NEW] public/uploads/products/ write/unlink
│       │   ├── image-storage-factory.ts         # [NEW] Seleciona Vercel Blob ou Local conforme BLOB_READ_WRITE_TOKEN
│       │   ├── prisma-catalog.repository.ts     # [MODIFY] deleteProduct + defaultImages em updateProduct
│       │   └── in-memory-catalog.repository.ts  # [MODIFY] deleteProduct + defaultImages em updateProduct
│       ├── application/
│       │   └── delete-product.use-case.ts       # [NEW] Exclusão protegida
│       └── domain/
│           └── validators.ts                    # [MODIFY] imageInputSchema aceita https://... e /...
└── app/
    ├── api/admin/
    │   ├── uploads/route.ts                     # [NEW] POST upload protegido por requireAdmin
    │   └── products/
    │       ├── route.ts                         # [MODIFY] Validação explícita de initialStock
    │       └── [productId]/route.ts             # [MODIFY] PATCH (cleanup imagens removidas) + DELETE
    └── (admin)/admin/products/
        ├── new/
        │   ├── page.tsx                         # [NEW] Server Component
        │   ├── product-create-form.tsx          # [NEW] Formulário completo de criação
        │   ├── quick-taxonomy-modals.tsx        # [NEW] Modais + Nova categoria / + Novo atributo
        │   └── variant-matrix-builder.ts        # [NEW] Gerador de slug, SKU e matriz cartesiana
        └── [productId]/
            ├── page.tsx                         # [NEW] Server Component (produto + estoque)
            └── product-edit-form.tsx            # [NEW] Edição (dados, defaultImages, variantes), ajuste de estoque e exclusão
```

## Generated Artifacts

- [research.md](./research.md)
- [data-model.md](./data-model.md)
- [contracts/admin-products-api.md](./contracts/admin-products-api.md)
- [quickstart.md](./quickstart.md)
