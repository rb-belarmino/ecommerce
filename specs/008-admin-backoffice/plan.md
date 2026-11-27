# Implementation Plan: Painel Administrativo (/admin)

**Branch**: `008-admin-backoffice` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/008-admin-backoffice/spec.md)

**Input**: Feature specification from `/specs/008-admin-backoffice/spec.md`

## Summary

Implementar o painel administrativo completo em `/admin` e sua camada de APIs protegidas (`/api/admin/*`) seguindo a arquitetura Ports & Adapters já estabelecida nas Specs 001–007. O painel reutiliza a autenticação por cookie HMAC existente (`requireAdmin()`), os casos de uso de `catalog`, `inventory`, `orders` e `coupons`, e adiciona um módulo `src/modules/admin/` para métricas operacionais do dashboard e orquestração administrativa, além de telas em `src/app/(admin)/admin/*` com textos em pt-BR e rotas/identificadores em inglês.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), Node.js 20+, Next.js 16 (App Router)  
**Primary Dependencies**: Next.js, React 19, Prisma ORM 7, Zod, Tailwind CSS  
**Storage**: PostgreSQL (Neon) via Prisma ORM — **sem necessidade de nova migration** (todas as entidades necessárias já existem no `prisma/schema.prisma`)  
**Testing**: Vitest (testes unitários em memória + testes de integração/autorização)  
**Target Platform**: Web (Desktop/Tablet responsivo para operadores da loja)  
**Project Type**: Fullstack web application (`src/modules/*` + `src/app/(admin)/admin/*` + `src/app/api/admin/*`)  
**Performance Goals**: Dashboard e listagens administrativas < 300ms em consultas paginadas/filtradas  
**Constraints**: RBAC server-side obrigatório (`401`/`403` em APIs; redirect `/login?redirect=/admin` para visitantes e tela `403` para `CUSTOMER` nas páginas); rotas e código em inglês, UI em pt-BR  
**Scale/Scope**: Operação de catálogo variável, estoque, pedidos e cupons para backoffice de pequeno/médio porte

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Princípio I (Ports & Adapters)**: `src/modules/admin/` isola regras de dashboard e orquestração atrás de `ports/` (`AdminDashboardPort`, `AdminCatalogPort`, `AdminOrderPort`, `AdminCouponPort`), sem importar Prisma ou Next.js no domínio/aplicação. **PASS**
- **Princípio II (Integridade Transacional & Snapshot Imutável)**: Ajustes de estoque usam `AdjustStockUseCase` (`prisma.$transaction`); cancelamento de pedido usa `TransitionOrderStatusUseCase` com devolução atômica de estoque; edições de produto/variante não alteram `OrderItem` históricos. **PASS**
- **Princípio III (Testes & Qualidade por Spec)**: Testes unitários para RBAC/admin use-cases, matriz de variantes, transição/cancelamento de pedido com alerta de estorno e gestão de cupons usando repositórios em memória. **PASS**
- **Princípio IV (Segurança, Validação & Idempotência)**: Todas as entradas validadas com Zod; `requireAdmin()` aplicado no servidor em `src/app/(admin)/admin/layout.tsx` e em todos os Route Handlers de `/api/admin/**`. **PASS**
- **Princípio V (Incremental Spec-a-Spec & Idioma)**: Rotas (`/admin`, `/admin/products`, `/admin/orders`, `/admin/coupons`, `/api/admin/*`) e símbolos em inglês; UI e erros em pt-BR. **PASS**

## Project Structure

### Documentation (this feature)

```text
specs/008-admin-backoffice/
├── plan.md              # Este arquivo
├── research.md          # Decisões técnicas e reutilização de módulos
├── data-model.md        # Visões agregadas e contratos de domínio (sem alterações no schema.prisma)
├── quickstart.md        # Roteiro de validação manual e automatizada
├── contracts/
│   └── admin-api.md     # Contratos REST de /api/admin/*
└── tasks.md             # Gerado por /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── modules/
│   ├── admin/
│   │   ├── domain/
│   │   │   ├── entities.ts
│   │   │   ├── errors.ts
│   │   │   └── validators.ts
│   │   ├── ports/
│   │   │   └── admin-dashboard.port.ts
│   │   ├── application/
│   │   │   └── get-admin-dashboard.use-case.ts
│   │   └── infrastructure/
│   │       ├── admin-auth.ts
│   │       ├── admin-container.ts
│   │       ├── http-error.ts
│   │       ├── in-memory-admin-dashboard.adapter.ts
│   │       └── prisma-admin-dashboard.adapter.ts
│   ├── catalog/         # Extensão para listagem admin, update de produto/variante e invalidação de cache
│   ├── coupons/         # Extensão para listar, criar e atualizar cupons
│   └── orders/          # Extensão para listagem/busca admin e sinalização de estorno ao cancelar pedido pago
├── app/
│   ├── (admin)/
│   │   └── admin/
│   │       ├── layout.tsx
│   │       ├── page.tsx
│   │       ├── products/
│   │       │   ├── page.tsx
│   │       │   ├── new/page.tsx
│   │       │   └── [productId]/page.tsx
│   │       ├── orders/
│   │       │   ├── page.tsx
│   │       │   └── [orderNumber]/page.tsx
│   │       └── coupons/
│   │           └── page.tsx
│   └── api/
│       └── admin/
│           ├── dashboard/route.ts
│           ├── products/
│           │   ├── route.ts
│           │   └── [productId]/route.ts
│           ├── categories/route.ts
│           ├── attributes/route.ts
│           ├── inventory/[variantId]/adjust/route.ts
│           ├── orders/
│           │   ├── route.ts
│           │   └── [orderNumber]/
│           │       ├── route.ts
│           │       └── status/route.ts
│           └── coupons/
│               ├── route.ts
│               └── [couponId]/route.ts
tests/
└── unit/
    └── admin/
        └── admin-backoffice.test.ts
```

**Structure Decision**: Manter Storefront (`src/app/(storefront)`) e Painel Admin (`src/app/(admin)/admin`) na mesma aplicação Next.js App Router, isolando layouts e RBAC no route group `(admin)`, e reutilizando os módulos de domínio existentes (`catalog`, `inventory`, `orders`, `coupons`, `customers`) complementados por `src/modules/admin/`.

## Complexity Tracking

Nenhuma violação da Constitution identificada.
