# Implementation Plan: Carrinho de Compras

**Branch**: `003-shopping-cart` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/003-shopping-cart/spec.md)

**Input**: Feature specification from `/specs/003-shopping-cart/spec.md`

## Summary

Implementar o módulo modular de **Carrinho de Compras** (`src/modules/cart`) seguindo **Ports & Adapters**, com persistência em PostgreSQL (Neon) para visitantes (`sessionToken` via cookie HTTP-only) e clientes autenticados (`customerId`), validação em tempo real de preço vigente e estoque disponível via `CartVariantLookupPort`, mesclagem de carrinhos no login (`MergeCartsUseCase`), integração com o botão "Adicionar ao Carrinho" na PDP (com confirmação visual e atalho "Ver carrinho"), badge reativo no cabeçalho e página `/carrinho`.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), Next.js 15+ (App Router)

**Primary Dependencies**: Prisma ORM, Zod, React Context (sincronização do badge no cabeçalho)

**Storage**: PostgreSQL (Neon) via Prisma (`Cart`, `CartItem`)

**Testing**: Vitest (testes unitários de cálculo/validação/mesclagem in-memory)

**Target Platform**: Web (Storefront + API Route Handlers)

**Constraints**: Preços sempre calculados em centavos sobre valores vigentes do catálogo; consolidação de SKUs duplicados; itens indisponíveis excluídos do subtotal comprável e bloqueando checkout.

## Constitution Check

| Princípio | Verificação | Status |
| :--- | :--- | :--- |
| **I. Arquitetura Modular & Ports/Adapters** | `src/modules/cart/domain` e `application` dependem apenas de `CartRepositoryPort` e `CartVariantLookupPort`. | PASS |
| **II. Integridade Transacional & Snapshot** | Consolidação de itens (`upsert` por `cartId + variantId`) e `mergeCarts` rodam em `prisma.$transaction`. | PASS |
| **III. Testes & Qualidade por Spec** | Testes unitários de cálculo de subtotal, validação de estoque, remoção com qty=0 e mesclagem. | PASS |
| **IV. Segurança, Validação & Idempotência** | Payloads validados com Zod; cookie `cart_session` HTTP-only. | PASS |
| **V. Desenvolvimento Incremental Spec-a-Spec** | Contrato `merge` pronto para Spec 004; `customerId` opcional sem acoplamento prematuro. | PASS |

## Project Structure

```text
prisma/
└── schema.prisma                                      # + Cart, CartItem, CartStatus

src/
├── modules/cart/
│   ├── domain/
│   │   ├── entities.ts
│   │   ├── errors.ts
│   │   ├── validators.ts
│   │   └── cart-calculator.ts
│   ├── ports/
│   │   ├── cart-repository.port.ts
│   │   └── cart-variant-lookup.port.ts
│   ├── application/
│   │   ├── get-cart.use-case.ts
│   │   ├── add-to-cart.use-case.ts
│   │   ├── update-cart-item.use-case.ts
│   │   ├── remove-cart-item.use-case.ts
│   │   └── merge-carts.use-case.ts
│   └── infrastructure/
│       ├── prisma-cart.repository.ts
│       ├── in-memory-cart.repository.ts
│       ├── prisma-cart-variant-lookup.adapter.ts
│       ├── cart-session.ts
│       ├── cart-container.ts
│       └── http-error.ts
└── app/
    ├── layout.tsx                                     # + CartProvider & CartBadge no header
    ├── (storefront)/
    │   ├── _components/
    │   │   ├── cart-provider.tsx
    │   │   └── cart-badge.tsx
    │   ├── produto/[slug]/variant-selector.tsx        # + POST /api/cart/items + banner "Ver carrinho"
    │   └── carrinho/
    │       ├── page.tsx
    │       └── cart-view.tsx
    └── api/cart/
        ├── route.ts                                   # GET carrinho hidratado
        ├── items/route.ts                             # POST adicionar item
        ├── items/[variantId]/route.ts                 # PATCH atualizar qty, DELETE remover
        └── merge/route.ts                             # POST mesclar carrinho visitante -> customerId

tests/
└── unit/cart/
    └── cart-use-cases.test.ts
```

## Complexity Tracking

Nenhuma violação à Constitution identificada.
