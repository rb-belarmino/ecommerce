---

description: "Task list for Spec 004 — Clientes, Autenticação & Endereços"
---

# Tasks: Clientes, Autenticação & Endereços (Spec 004)

**Input**: Design documents from `/specs/004-customers-auth-addresses/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/customers-api.md`

**Tests**: Incluídos conforme Princípio III da Constitution.

---

## Phase 1: Setup

- [X] T001 Create modular directory structure (`src/modules/customers/{domain,ports,application,infrastructure}`, `tests/unit/customers`) per `plan.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T002 Add `UserRole`, `User` (`User.email`, `User.phone`, `User.marketingOptIn`, `User.role`), `Address` (`Address.postalCode`, `Address.state`, `Address.isDefault`), and `PasswordResetToken` (`PasswordResetToken.tokenHash`, `PasswordResetToken.expiresAt`, `PasswordResetToken.usedAt`) models to `prisma/schema.prisma` per `data-model.md`
- [X] T003 [P] Define pure domain entities, errors, and Zod validators (password >= 8 chars, CEP 8 digits, UF 2 letters) in `src/modules/customers/domain/`
- [X] T004 [P] Define ports (`CustomerRepositoryPort`, `PasswordHasherPort`, `EmailSenderPort`, `CartMergerPort`) in `src/modules/customers/ports/`
- [X] T005 [P] Implement `InMemoryCustomerRepository`, `ScryptPasswordHasherAdapter`, and `ConsoleEmailSenderAdapter` in `src/modules/customers/infrastructure/`
- [X] T006 Implement `PrismaCustomerRepository` and `CartModuleMergerAdapter` in `src/modules/customers/infrastructure/`
- [X] T007 [P] Implement HMAC signed session cookie & RBAC helpers (`auth-session.ts`: `getSessionUser`, `requireAuth`, `requireAdmin`), `customers-container.ts`, and `http-error.ts` in `src/modules/customers/infrastructure/`
- [X] T008 Update `prisma/seed.ts` to seed default `ADMIN` and `CUSTOMER` accounts

---

## Phase 3: User Story 1 - Cadastro, Login & Mesclagem de Carrinho (Priority: P1) 🎯 MVP

- [X] T009 [P] [US1] Write unit tests for registration, login, duplicate email, invalid credentials, automatic cart merge, address default switching, RBAC guards, and password reset in `tests/unit/customers/customers-use-cases.test.ts`
- [X] T010 [US1] Implement `RegisterCustomerUseCase` and `LoginUseCase` in `src/modules/customers/application/`
- [X] T011 [P] [US1] Implement `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, and `/api/auth/me` Route Handlers in `src/app/api/auth/`
- [X] T012 [US1] Update `/api/cart/**` to resolve `{ customerId }` automatically when `auth_session` is present
- [X] T013 [P] [US1] Build `/login` and `/cadastro` pages and header auth indicator in `src/app/(storefront)/{login,cadastro}/page.tsx` and `src/app/layout.tsx`

---

## Phase 4: User Story 2 - Perfil & Múltiplos Endereços (Priority: P2)

- [X] T014 [US2] Implement `ProfileUseCase` and `AddressesUseCase` (auto-default first address, atomic `isDefault` switch, ownership isolation) in `src/modules/customers/application/`
- [X] T015 [P] [US2] Implement `/api/account/profile`, `/api/account/addresses`, and `/api/account/addresses/[id]` Route Handlers in `src/app/api/account/`
- [X] T016 [US2] Build `/conta` page (profile editor + addresses CRUD) in `src/app/(storefront)/conta/page.tsx`

---

## Phase 5: User Story 3 - RBAC & Recuperação de Senha (Priority: P3)

- [X] T017 [US3] Implement `PasswordResetUseCase` (request + confirm single-use token) in `src/modules/customers/application/password-reset.use-case.ts`, `/api/auth/password-reset/{request,confirm}`, and `/recuperar-senha` page

---

## Phase 6: Polish & Verification

- [X] T018 Run `npx prisma generate`, `npm run typecheck`, `npm run lint`, and `npm test`
- [ ] T019 Run Neon migration (`npx prisma migrate dev --name add_customers_auth`) and `npm run db:seed` validating `quickstart.md`
