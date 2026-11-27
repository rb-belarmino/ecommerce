# Implementation Plan: Checkout Híbrido & Ciclo de Pedido

**Branch**: `006-checkout-order-lifecycle` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/006-checkout-order-lifecycle/spec.md)

## Summary

Implementar o módulo modular `src/modules/orders` (Ports & Adapters) cobrindo checkout híbrido (`/checkout`), criação atômica de `Order` + `OrderItem` com snapshot imutável, integração com Estoque (Spec 002), Carrinho (Spec 003), Clientes (Spec 004) e Frete/Cupons (Spec 005), máquina de estados do pedido, página `/orders/[orderNumber]` com criação de conta pós-compra em 1 clique e histórico de pedidos em `/account`.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), Next.js 15+ (App Router)

**Primary Dependencies**: Prisma ORM, Zod, `node:crypto`

**Storage**: PostgreSQL (Neon) via Prisma (`Order`, `OrderItem`, `OrderStatus`)

**Testing**: Vitest (testes unitários de máquina de estados, snapshot imutável, compensação de reserva e criação pós-compra)

**Constraints**: Rotas/código em inglês (`/checkout`, `/orders/[orderNumber]`, `/api/checkout`, `/api/orders/*`), UI em pt-BR (`constitution.md v1.1.0`).

## Constitution Check

| Princípio | Verificação | Status |
| :--- | :--- | :--- |
| **I. Arquitetura Modular & Ports/Adapters** | `orders/application` depende de `OrderRepositoryPort`, `OrderStockPort`, `OrderShippingPort`, `OrderCouponPort`, `OrderCartPort`, `OrderAccountPort`. | PASS |
| **II. Integridade Transacional & Snapshot** | `OrderItem` grava snapshot completo de SKU/atributos/preço; `Order` grava snapshot de endereço/frete; criação e cupom são atômicos. | PASS |
| **III. Testes & Qualidade por Spec** | Testes unitários cobrindo checkout guest/autenticado, snapshot imutável, máquina de estados e claim pós-compra. | PASS |
| **IV. Segurança & Validação** | Zod nas entradas; `guestAccessToken` + `requireAuth` protegendo acesso a pedidos. | PASS |
| **V. Convenção de Idioma & Spec-a-Spec** | Rotas e código em inglês; UI em pt-BR. | PASS |

## Project Structure

```text
prisma/
└── schema.prisma                                      # + OrderStatus, Order, OrderItem

src/
├── modules/orders/
│   ├── domain/
│   │   ├── entities.ts
│   │   ├── errors.ts
│   │   ├── validators.ts
│   │   └── order-state-machine.ts
│   ├── ports/
│   │   ├── order-repository.port.ts
│   │   └── order-integrations.port.ts
│   ├── application/
│   │   ├── place-order.use-case.ts
│   │   ├── transition-order-status.use-case.ts
│   │   ├── get-order.use-case.ts
│   │   ├── list-customer-orders.use-case.ts
│   │   └── claim-guest-order-account.use-case.ts
│   └── infrastructure/
│       ├── prisma-order.repository.ts
│       ├── in-memory-order.repository.ts
│       ├── order-integrations.adapter.ts
│       ├── guest-order-cookie.ts
│       ├── orders-container.ts
│       └── http-error.ts
└── app/
    ├── (storefront)/
    │   ├── cart/cart-view.tsx                         # + Link "Finalizar Compra" -> /checkout
    │   ├── checkout/
    │   │   ├── page.tsx
    │   │   └── checkout-view.tsx
    │   ├── orders/[orderNumber]/
    │   │   ├── page.tsx
    │   │   └── order-detail-view.tsx                  # + Card pós-compra de 1 clique
    │   └── account/
    │       ├── page.tsx
    │       └── account-view.tsx                       # + Histórico de pedidos
    └── api/
        ├── checkout/route.ts                          # POST
        └── orders/
            ├── route.ts                               # GET (meus pedidos)
            └── [orderNumber]/
                ├── route.ts                           # GET detalhe
                ├── transition/route.ts                # POST transição de status
                └── claim-account/route.ts             # POST criar conta pós-compra

tests/
└── unit/orders/
    └── orders-use-cases.test.ts
```

## Complexity Tracking

Nenhuma violação à Constitution identificada.
