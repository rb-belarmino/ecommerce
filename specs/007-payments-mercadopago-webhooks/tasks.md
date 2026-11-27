---

description: "Task list for Spec 007 — Pagamentos (Mercado Pago) & Webhooks"
---

# Tasks: Pagamentos (Mercado Pago) & Webhooks (Spec 007)

**Input**: Design documents from `/specs/007-payments-mercadopago-webhooks/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/payments-api.md`

**Tests**: Incluídos conforme Princípio III da Constitution.

---

## Phase 1: Setup

- [X] T001 Install `qrcode` + `@types/qrcode` and create `src/modules/payments/{domain,ports,application,infrastructure}` and `tests/unit/payments`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T002 Add `PaymentMethod`, `PaymentStatus`, `PaymentTransaction` (`PaymentTransaction.externalPaymentId`, `PaymentTransaction.status`, `PaymentTransaction.amountCents`, `PaymentTransaction.pixCopyPaste`, `PaymentTransaction.pixQrCodeBase64`, `PaymentTransaction.checkoutUrl`), and `WebhookEvent` (`WebhookEvent.provider`, `WebhookEvent.externalEventId`) to `prisma/schema.prisma` per `data-model.md`
- [X] T003 [P] Define domain entities, errors, and Zod validators in `src/modules/payments/domain/`
- [X] T004 [P] Define ports (`PaymentGatewayPort`, `PaymentRepositoryPort`, `PaymentOrderPort`) in `src/modules/payments/ports/`
- [X] T005 [P] Implement `InMemoryPaymentRepository` in `src/modules/payments/infrastructure/in-memory-payment.repository.ts`
- [X] T006 Implement `PrismaPaymentRepository`, `OrderModulePaymentAdapter`, `MercadoPagoAdapter` (Pix QR + Checkout Pro + HMAC verification), `payments-container.ts`, and `http-error.ts` in `src/modules/payments/infrastructure/`

---

## Phase 3: User Story 1 & 2 - Pagamento Desacoplado & Webhooks Idempotentes (Priority: P1/P2) 🎯 MVP

- [X] T007 [P] [US1] Write unit tests for `CreatePaymentUseCase` (PIX, CHECKOUT_PRO, reuse pending, block non-pending order) and `HandlePaymentWebhookUseCase` (HMAC verification `401`, idempotent duplicate `WebhookEvent`, order `PAID`/`CANCELLED`/`REFUNDED` transitions) in `tests/unit/payments/payments-use-cases.test.ts`
- [X] T008 [US1] Implement `CreatePaymentUseCase` and `GetOrderPaymentsUseCase` in `src/modules/payments/application/`
- [X] T009 [US2] Implement `HandlePaymentWebhookUseCase` in `src/modules/payments/application/handle-payment-webhook.use-case.ts`
- [X] T010 [P] [US1] Implement `POST /api/payments` in `src/app/api/payments/route.ts` and `POST /api/payments/webhooks/mercadopago` in `src/app/api/payments/webhooks/mercadopago/route.ts`

---

## Phase 4: User Story 3 - UI de Pagamento & QR Code em `/orders/[orderNumber]` (Priority: P3)

- [X] T011 [US3] Update `src/app/(storefront)/orders/[orderNumber]/page.tsx` and `order-detail-view.tsx` to show **Pagar com Pix** (QR Code PNG + Copia e Cola) and **Pagar com Cartão / Boleto** (Checkout Pro) plus sandbox simulation button when in dev

---

## Phase 5: Polish & Verification

- [X] T012 Update `.env.example` with `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL`
- [X] T013 Run `npx prisma generate`, `npm run typecheck`, `npm run lint`, and `npm test`
- [ ] T014 Run Neon migration (`npx prisma migrate dev --name add_payments`) validating `quickstart.md`
