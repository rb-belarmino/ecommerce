# Implementation Plan: Frete (Melhor Envio + Correios) & Cupons

**Branch**: `005-shipping-coupons-pricing` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/005-shipping-coupons-pricing/spec.md)

## Summary

Implementar os módulos desacoplados `src/modules/shipping` (`ShippingProviderPort`, `ShippingAggregator`, `MelhorEnvioAdapter`, `CorreiosAdapter`) e `src/modules/coupons` (`CouponRepositoryPort`, `ValidateCouponUseCase`), além dos endpoints `POST /api/shipping/quote` e `POST /api/coupons/validate`, integrando simulador de frete e cupom diretamente em `/cart`.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), Next.js 15+ (App Router)

**Primary Dependencies**: Prisma ORM, Zod, `fetch` nativo (para APIs Melhor Envio / Correios)

**Storage**: PostgreSQL (Neon) via Prisma (`Coupon`)

**Testing**: Vitest (testes unitários de agregador, falha parcial, deduplicação, cálculo de pacote e regras de cupom)

**Constraints**: Rotas/código em inglês, UI/mensagens em pt-BR (`constitution.md v1.1.0`).

## Constitution Check

| Princípio | Verificação | Status |
| :--- | :--- | :--- |
| **I. Arquitetura Modular & Ports/Adapters** | `ShippingAggregator` e casos de uso dependem apenas de `ShippingProviderPort`, `ShippingItemLookupPort` e `CouponRepositoryPort`. | PASS |
| **II. Integridade Transacional** | Incremento atômico de `Coupon.usedCount` preparado para Spec 006. | PASS |
| **III. Testes & Qualidade por Spec** | Testes unitários para deduplicação, falha parcial, pacote e cupons. | PASS |
| **IV. Segurança & Validação** | Payloads validados com Zod. | PASS |
| **V. Convenção de Idioma & Spec-a-Spec** | Rotas e componentes 100% em inglês; UI em pt-BR. | PASS |

## Project Structure

```text
prisma/
├── schema.prisma                                      # + Coupon, CouponType
└── seed.ts                                            # + cupons BEMVINDO10 e DESCONTO20

src/
├── modules/
│   ├── shipping/
│   │   ├── domain/
│   │   │   ├── entities.ts
│   │   │   ├── errors.ts
│   │   │   ├── validators.ts
│   │   │   ├── package-calculator.ts
│   │   │   └── shipping-aggregator.ts
│   │   ├── ports/
│   │   │   ├── shipping-provider.port.ts
│   │   │   └── shipping-item-lookup.port.ts
│   │   ├── application/
│   │   │   └── quote-shipping.use-case.ts
│   │   └── infrastructure/
│   │       ├── melhor-envio.adapter.ts
│   │       ├── correios.adapter.ts
│   │       ├── prisma-shipping-item-lookup.adapter.ts
│   │       ├── shipping-container.ts
│   │       └── http-error.ts
│   └── coupons/
│       ├── domain/
│       │   ├── entities.ts
│       │   ├── errors.ts
│       │   ├── validators.ts
│       │   └── coupon-calculator.ts
│       ├── ports/
│       │   └── coupon-repository.port.ts
│       ├── application/
│       │   └── validate-coupon.use-case.ts
│       └── infrastructure/
│           ├── prisma-coupon.repository.ts
│           ├── in-memory-coupon.repository.ts
│           ├── coupons-container.ts
│           └── http-error.ts
└── app/
    ├── (storefront)/cart/cart-view.tsx                # + simulador CEP + seletor frete + cupom
    └── api/
        ├── shipping/quote/route.ts                    # POST
        └── coupons/validate/route.ts                  # POST

tests/
└── unit/
    ├── shipping/shipping-aggregator.test.ts
    └── coupons/coupons-use-cases.test.ts
```

## Complexity Tracking

Nenhuma violação à Constitution identificada.
