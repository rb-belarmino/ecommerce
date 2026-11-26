# Implementation Plan: Catálogo & Produtos Variáveis

**Branch**: `001-catalog-variable-products` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/001-catalog-variable-products/spec.md)

**Input**: Feature specification from `/specs/001-catalog-variable-products/spec.md`

## Summary

Implementar a fundação da aplicação Next.js (App Router + TypeScript strict + PostgreSQL/Neon + Prisma) e o módulo completo de **Catálogo & Produtos Variáveis** (`src/modules/catalog`) seguindo arquitetura modular **Ports & Adapters**. O sistema suportará categorias hierárquicas, atributos reutilizáveis, produtos pai, variantes (SKUs) com unicidade de combinação garantida por `combinationKey`, imagens com fallback para o produto pai, vitrine com filtros por categoria/atributos e página de produto (PDP) com seletor dinâmico de variações.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), Node.js 20+, Next.js 15+ (App Router)

**Primary Dependencies**: Next.js, React, Prisma ORM, Zod, Tailwind CSS

**Storage**: PostgreSQL (Neon) via Prisma (`DATABASE_URL` pooled + `DIRECT_URL` para migrations)

**Testing**: Vitest (testes unitários de domínio com portas in-memory + testes de integração de casos de uso/API)

**Target Platform**: Web (Storefront SSR/RSC + Route Handlers API)

**Project Type**: Web application fullstack modular (Next.js monolito modular)

**Performance Goals**: Troca de seleção de variante na PDP < 200ms no cliente (matriz pré-carregada no SSR); listagem paginada < 300ms.

**Constraints**: Preços em centavos (`Int`), `combinationKey` único por produto pai, SKU globalmente único, `promoPriceCents < priceCents`, fallback de imagens para o produto pai, zero acoplamento do domínio ao Prisma ou Next.js.

**Scale/Scope**: Spec 001 (Fundação do projeto + módulo `catalog` + Storefront vitrine e PDP + seed inicial).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
| :--- | :--- | :--- |
| **I. Arquitetura Modular & Ports/Adapters** | Domínio e casos de uso em `src/modules/catalog/domain` e `application` dependem apenas de `ports/` (`CatalogRepositoryPort`, `VariantAvailabilityPort`), nunca de Prisma ou Next.js diretamente. | PASS |
| **II. Integridade Transacional & Snapshot** | Criação de produto pai + variantes + imagens ocorre em transação atômica; `combinationKey` e `sku` têm constraints únicas no PostgreSQL. | PASS |
| **III. Testes & Qualidade por Spec** | Plano inclui testes unitários de domínio (matriz de variantes, preço resumido, validações) e testes de integração de repositório/API. | PASS |
| **IV. Segurança, Validação & Idempotência** | Todos os payloads de entrada das rotas `/api/catalog/*` são validados com Zod. | PASS |
| **V. Desenvolvimento Incremental Spec-a-Spec** | Escopo estritamente delimitado ao catálogo; estoque quantitativo fica desacoplado atrás de `VariantAvailabilityPort` para a Spec 002. | PASS |

**Post-Design Re-check**: Todos os contratos e o `data-model.md` respeitam os 5 princípios sem violações.

## Project Structure

### Documentation (this feature)

```text
specs/001-catalog-variable-products/
├── plan.md              # Este arquivo
├── research.md          # Decisões técnicas (Phase 0)
├── data-model.md        # Modelo de dados Prisma e regras (Phase 1)
├── quickstart.md        # Guia de validação ponta-a-ponta (Phase 1)
├── contracts/           # Contratos de API e Zod (Phase 1)
│   └── catalog-api.md
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma
└── seed.ts

src/
├── app/
│   ├── (storefront)/
│   │   ├── page.tsx                  # Vitrine principal + filtros
│   │   ├── categoria/[slug]/page.tsx # Listagem por categoria
│   │   └── produto/[slug]/page.tsx   # PDP com seletor dinâmico de variações
│   └── api/
│       └── catalog/
│           ├── products/route.ts
│           ├── products/[slug]/route.ts
│           ├── categories/route.ts
│           └── attributes/route.ts
├── modules/
│   └── catalog/
│       ├── domain/
│       │   ├── entities.ts
│       │   ├── errors.ts
│       │   ├── variant-matrix.ts     # Regras de combinação, disponibilidade, preço resumido, fallback de imagem
│       │   └── validators.ts
│       ├── ports/
│       │   ├── catalog-repository.port.ts
│       │   └── variant-availability.port.ts
│       ├── application/
│       │   ├── list-products.use-case.ts
│       │   ├── get-product-by-slug.use-case.ts
│       │   ├── create-product.use-case.ts
│       │   ├── create-category.use-case.ts
│       │   └── create-attribute.use-case.ts
│       └── infrastructure/
│           ├── prisma-catalog.repository.ts
│           ├── active-status-availability.adapter.ts
│           └── in-memory-catalog.repository.ts
└── shared/
    ├── infrastructure/
    │   └── prisma.ts
    └── utils/
        └── money.ts

tests/
├── unit/
│   └── catalog/
│       ├── variant-matrix.test.ts
│       └── create-product.test.ts
└── integration/
    └── catalog/
        └── catalog-api.test.ts
```

**Structure Decision**: Monolito modular em Next.js App Router na raiz do repositório, separando `src/app` (camada de entrega HTTP/UI) de `src/modules/catalog` (domínio, portas, casos de uso e adaptadores Prisma/In-Memory).

## Complexity Tracking

Nenhuma violação à Constitution identificada.
