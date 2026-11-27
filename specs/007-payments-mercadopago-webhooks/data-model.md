# Data Model: Pagamentos & Webhooks (Spec 007)

## `PaymentMethod`
`PIX | CHECKOUT_PRO`

## `PaymentStatus`
`PENDING | APPROVED | REJECTED | CANCELLED | REFUNDED`

## `PaymentTransaction`
- `id`: `String` (`@id @default(cuid())`)
- `orderId`: `String` (FK -> `Order`, `onDelete: Cascade`)
- `provider`: `String` (`MERCADO_PAGO`)
- `method`: `PaymentMethod`
- `externalPaymentId`: `String` (`@index`)
- `status`: `PaymentStatus` (default `PENDING`)
- `amountCents`: `Int`
- `pixCopyPaste`: `String?`
- `pixQrCodeBase64`: `String?`
- `checkoutUrl`: `String?`
- `rawPayload`: `String?`
- `createdAt`, `updatedAt`: `DateTime`

## `WebhookEvent`
- `id`: `String` (`@id @default(cuid())`)
- `provider`: `String`
- `externalEventId`: `String`
- `eventType`: `String`
- `processedAt`: `DateTime` (`@default(now())`)
- Constraint: `@@unique([provider, externalEventId])`
