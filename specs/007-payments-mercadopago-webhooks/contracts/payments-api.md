# API Contracts: Pagamentos & Webhooks (Spec 007)

- `POST /api/payments`: `{ orderNumber, method: 'PIX' | 'CHECKOUT_PRO', token? }` → `201 Created` (`{ data: PaymentTransaction }`, reaproveita se já houver `PENDING` do mesmo método).
- `POST /api/payments/webhooks/mercadopago`: Recebe evento do Mercado Pago, valida `x-signature` HMAC (`401` se inválido), registra `WebhookEvent` (retorna `200 { received: true, duplicate: true }` se repetido) e atualiza pedido/estoque.
