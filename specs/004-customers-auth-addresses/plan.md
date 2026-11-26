# Implementation Plan: Clientes, Autenticação & Endereços

**Branch**: `004-customers-auth-addresses` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/004-customers-auth-addresses/spec.md)

**Input**: Feature specification from `/specs/004-customers-auth-addresses/spec.md`

## Summary

Implementar o módulo modular de **Clientes, Autenticação & Endereços** (`src/modules/customers`) seguindo **Ports & Adapters**, com cadastro/login/logout via cookie HTTP-only assinado (`auth_session`), `phone` (WhatsApp) e `marketingOptIn` para suportar o modelo de **Checkout Híbrido**, mesclagem automática do carrinho anônimo (Spec 003), gestão de perfil e múltiplos endereços com validação de CEP e endereço padrão único, RBAC no servidor (`CUSTOMER` vs `ADMIN`), recuperação de senha via token de uso único e páginas `/login`, `/cadastro`, `/recuperar-senha` e `/conta`.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), Next.js 15+ (App Router)

**Primary Dependencies**: Prisma ORM, Zod, `node:crypto` (`scrypt` + HMAC-SHA256)

**Storage**: PostgreSQL (Neon) via Prisma (`User`, `Address`, `PasswordResetToken`)

**Testing**: Vitest (testes unitários in-memory de auth, RBAC, endereços, reset de senha e merge de carrinho)

**Constraints**: Senhas >= 8 chars com hash `scrypt`; CEP 8 dígitos; máximo 1 endereço `isDefault` por cliente; RBAC validado no servidor.

## Constitution Check

| Princípio | Verificação | Status |
| :--- | :--- | :--- |
| **I. Arquitetura Modular & Ports/Adapters** | Domínio e casos de uso dependem de `CustomerRepositoryPort`, `PasswordHasherPort`, `EmailSenderPort` e `CartMergerPort`. | PASS |
| **II. Integridade Transacional** | Troca de endereço padrão (`isDefault`) e consumo de `PasswordResetToken` executam em `prisma.$transaction`. | PASS |
| **III. Testes & Qualidade por Spec** | Testes unitários cobrindo cadastro, login, RBAC, endereço padrão único e reset de senha. | PASS |
| **IV. Segurança, Validação & Idempotência** | Zod nas entradas, cookies HTTP-only assinados, RBAC server-side (`401`/`403`), tokens de reset hasheados de uso único. | PASS |
| **V. Desenvolvimento Incremental Spec-a-Spec** | Integração com Spec 003 via `CartMergerPort` e preparação limpa para Spec 006 (Checkout Híbrido) e Spec 008 (`/admin`). | PASS |

## Project Structure

```text
prisma/
├── schema.prisma                                      # + User, Address, PasswordResetToken, UserRole
└── seed.ts                                            # + usuário ADMIN e CUSTOMER de exemplo

src/
├── modules/customers/
│   ├── domain/
│   │   ├── entities.ts
│   │   ├── errors.ts
│   │   └── validators.ts                              # Zod: senha >= 8, CEP 8 dígitos, UF 2 letras
│   ├── ports/
│   │   ├── customer-repository.port.ts
│   │   ├── password-hasher.port.ts
│   │   ├── email-sender.port.ts
│   │   └── cart-merger.port.ts
│   ├── application/
│   │   ├── register-customer.use-case.ts
│   │   ├── login.use-case.ts
│   │   ├── profile.use-case.ts                        # get/update profile
│   │   ├── addresses.use-case.ts                      # list/create/update/delete/setDefault
│   │   └── password-reset.use-case.ts                 # request + confirm reset
│   └── infrastructure/
│       ├── prisma-customer.repository.ts
│       ├── in-memory-customer.repository.ts
│       ├── scrypt-password-hasher.adapter.ts
│       ├── console-email-sender.adapter.ts
│       ├── cart-module-merger.adapter.ts
│       ├── auth-session.ts                            # HMAC cookie + getSessionUser + requireAuth/requireAdmin
│       ├── customers-container.ts
│       └── http-error.ts
└── app/
    ├── layout.tsx                                     # + link Entrar / Conta no header
    ├── (storefront)/
    │   ├── login/page.tsx
    │   ├── cadastro/page.tsx
    │   ├── recuperar-senha/page.tsx
    │   └── conta/page.tsx
    └── api/
        ├── auth/
        │   ├── register/route.ts
        │   ├── login/route.ts
        │   ├── logout/route.ts
        │   ├── me/route.ts
        │   ├── password-reset/request/route.ts
        │   └── password-reset/confirm/route.ts
        ├── account/
        │   ├── profile/route.ts
        │   └── addresses/
        │       ├── route.ts
        │       └── [id]/route.ts
        └── cart/**                                    # atualizado para resolver customerId quando logado

tests/
└── unit/customers/
    └── customers-use-cases.test.ts
```

## Complexity Tracking

Nenhuma violação à Constitution identificada.
