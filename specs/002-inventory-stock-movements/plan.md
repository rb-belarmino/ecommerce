# Implementation Plan: Gestão de Estoque & Movimentações

**Branch**: `002-inventory-stock-movements` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/002-inventory-stock-movements/spec.md)

**Input**: Feature specification from `/specs/002-inventory-stock-movements/spec.md`

## Summary

Implementar o módulo modular de **Gestão de Estoque & Movimentações** (`src/modules/inventory`) seguindo **Ports & Adapters**, com saldo por SKU (`StockItem`), reservas temporárias atômicas multi-SKU com expiração híbrida e idempotência por `referenceId` (`StockReservation`), histórico auditável (`StockMovement`), integração ao Catálogo (Spec 001) via `VariantAvailabilityPort` (incluindo aviso `"Restam X unidades"` na PDP quando em estoque baixo) e invalidação automática do cache do catálogo quando a disponibilidade cruzar `0 ↔ >0`.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), Next.js 15+ (App Router)

**Primary Dependencies**: Prisma ORM, Zod, Next.js (`next/cache` apenas no adapter de infraestrutura)

**Storage**: PostgreSQL (Neon) via Prisma

**Testing**: Vitest (testes unitários de regras + concorrência simulada in-memory + testes de integração)

**Target Platform**: Web / API Route Handlers

**Project Type**: Módulo de domínio + APIs REST + adaptador para o módulo `catalog`

**Performance Goals**: Consulta em lote de disponibilidade na PDP/vitrine em 1 query (sem N+1); transação atômica de reserva < 150ms no banco.

**Constraints**: Zero overselling sob concorrência, idempotência de `reserve`/`confirm`/`release` por `referenceId`, nunca deixar `onHand < reserved` ou `< 0`.

## Constitution Check

| Princípio | Verificação | Status |
| :--- | :--- | :--- |
| **I. Arquitetura Modular & Ports/Adapters** | `src/modules/inventory/domain` e `application` dependem apenas de `InventoryRepositoryPort` e `CatalogCacheInvalidatorPort`. Integração com `catalog` ocorre via `VariantAvailabilityPort`. | PASS |
| **II. Integridade Transacional & Snapshot** | Reservas multi-SKU, confirmações e liberações usam `prisma.$transaction` com update condicional atômico e ordenação por `variantId`. | PASS |
| **III. Testes & Qualidade por Spec** | Testes unitários cobrindo concorrência, atomicidade multi-SKU, idempotência, expiração e alertas de estoque baixo. | PASS |
| **IV. Segurança, Validação & Idempotência** | Todos os payloads validados com Zod; `reserve`, `confirm` e `release` são idempotentes por `referenceId`. | PASS |
| **V. Desenvolvimento Incremental Spec-a-Spec** | Módulo `inventory` isolado; `catalog` consome apenas a porta `VariantAvailabilityPort`. | PASS |

## Project Structure

### Documentation (this feature)

```text
specs/002-inventory-stock-movements/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── inventory-api.md
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                                      # + StockItem, StockReservation, StockReservationItem, StockMovement
└── seed.ts                                            # + saldos iniciais para os SKUs do seed

src/
├── modules/
│   ├── catalog/
│   │   ├── ports/variant-availability.port.ts         # + método opcional em lote getAvailabilityDetails
│   │   ├── application/get-product-by-slug.use-case.ts # + availableQuantity & isLowStock por variante
│   │   └── infrastructure/catalog-container.ts        # injeta InventoryAvailabilityAdapter
│   └── inventory/
│       ├── domain/
│       │   ├── entities.ts
│       │   ├── errors.ts
│       │   └── validators.ts
│       ├── ports/
│       │   ├── inventory-repository.port.ts
│       │   └── cache-invalidator.port.ts
│       ├── application/
│       │   ├── adjust-stock.use-case.ts
│       │   ├── reserve-stock.use-case.ts
│       │   ├── confirm-reservation.use-case.ts
│       │   ├── release-reservation.use-case.ts
│       │   ├── refund-stock.use-case.ts
│       │   ├── get-stock-by-variant.use-case.ts
│       │   └── expire-reservations.use-case.ts
│       └── infrastructure/
│           ├── prisma-inventory.repository.ts
│           ├── in-memory-inventory.repository.ts
│           ├── inventory-availability.adapter.ts
│           ├── next-cache-invalidator.adapter.ts
│           ├── inventory-container.ts
│           └── http-error.ts
└── app/
    ├── (storefront)/produto/[slug]/variant-selector.tsx # + exibe "Restam X unidades" quando isLowStock
    └── api/inventory/
        ├── [variantId]/route.ts                       # GET saldo/extrato, POST movimentação manual
        └── reservations/
            ├── route.ts                               # POST criar reserva temporária
            ├── expire/route.ts                        # POST limpeza em lote de expiradas
            └── [referenceId]/
                ├── confirm/route.ts                   # POST confirmar baixa
                ├── release/route.ts                   # POST liberar reserva
                └── refund/route.ts                    # POST estornar pedido cancelado

tests/
├── unit/inventory/
│   └── inventory-use-cases.test.ts
└── integration/inventory/
    └── inventory-concurrency.test.ts
```

## Complexity Tracking

Nenhuma violação à Constitution identificada.
