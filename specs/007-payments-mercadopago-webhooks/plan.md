# Implementation Plan: Pagamentos (Mercado Pago) & Webhooks

**Branch**: `007-payments-mercadopago-webhooks` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/007-payments-mercadopago-webhooks/spec.md)

## Summary

Implementar o módulo modular `src/modules/payments` (Ports & Adapters) com `PaymentGatewayPort`, `MercadoPagoAdapter` (Pix com QR Code visual + Copia e Cola e Checkout Pro para Cartão/Boleto, com fallback sandbox local), registro de `PaymentTransaction` e `WebhookEvent` (idempotência + HMAC), integração com `TransitionOrderStatusUseCase` (Spec 006) e controles de pagamento na página `/orders/[orderNumber]`.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), Next.js 15+ (App Router)

**Primary Dependencies**: Prisma ORM, Zod, `qrcode`, `node:crypto`

**Storage**: PostgreSQL (Neon) via Prisma (`PaymentTransaction`, `WebhookEvent`)

**Testing**: Vitest (testes unitários de criação de pagamento, troca de método, assinatura HMAC inválida `401`, idempotência de webhook e transição de pedido)

## Constitution Check

| Princípio | Verificação | Status |
| :--- | :--- | :--- |
| **I. Arquitetura Modular & Ports/Adapters** | `payments/application` depende apenas de `PaymentGatewayPort`, `PaymentRepositoryPort` e `PaymentOrderPort`. | PASS |
| **II. Integridade Transacional** | `WebhookEvent` com chave única `[provider, externalEventId]` garante idempotência atômica. | PASS |
| **III. Testes & Qualidade por Spec** | Testes unitários cobrindo Pix/Checkout Pro, assinatura HMAC, idempotência e transições. | PASS |
| **IV. Segurança & Validação** | Zod nas entradas, validação HMAC no webhook (`401`), controle de acesso em `/api/payments`. | PASS |
| **V. Convenção de Idioma & Spec-a-Spec** | Rotas e código em inglês; UI em pt-BR (`constitution.md v1.1.0`). | PASS |

## Project Structure

```text
prisma/
└── schema.prisma                                      # + PaymentMethod, PaymentStatus, PaymentTransaction, WebhookEvent

src/
├── modules/payments/
│   ├── domain/
│   │   ├── entities.ts
│   │   ├── errors.ts
│   │   └── validators.ts
│   ├── ports/
│   │   ├── payment-gateway.port.ts
│   │   ├── payment-repository.port.ts
│   │   └── payment-order.port.ts
│   ├── application/
│   │   ├── create-payment.use-case.ts
│   │   ├── get-order-payments.use-case.ts
│   │   └── handle-payment-webhook.use-case.ts
│   └── infrastructure/
│       ├── mercado-pago.adapter.ts
│       ├── prisma-payment.repository.ts
│       ├── in-memory-payment.repository.ts
│       ├── order-module-payment.adapter.ts
│       ├── payments-container.ts
│       └── http-error.ts
└── app/
    ├── (storefront)/orders/[orderNumber]/
    │   ├── page.tsx                                   # + carrega transações do pedido
    │   └── order-detail-view.tsx                      # + botões Pagar com Pix / Cartão + QR Code + simular em dev
    └── api/payments/
        ├── route.ts                                   # POST iniciar pagamento
        └── webhooks/mercadopago/route.ts              # POST webhook idempotente com HMAC

tests/
└── unit/payments/
    └── payments-use-cases.test.ts
```

## Complexity Tracking

Nenhuma violação à Constitution identificada.
