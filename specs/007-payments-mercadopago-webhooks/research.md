# Research: Pagamentos (Mercado Pago) & Webhooks (Spec 007)

**Feature**: `007-payments-mercadopago-webhooks` | **Date**: 2026-11-26

## Decisões Técnicas

### 1. Porta `PaymentGatewayPort` + `MercadoPagoAdapter`
- **Decision**: Definir `PaymentGatewayPort` com `createPayment(...)` e `parseAndVerifyWebhook(...)` em `src/modules/payments/ports/payment-gateway.port.ts`, implementado por `MercadoPagoAdapter`.
- **Rationale**: Permite trocar de gateway (ex.: Stone, Pagar.me, Stripe) substituindo apenas o adapter em `payments-container.ts` sem alterar regras de pedido ou estoque (Princípio I).

### 2. QR Code Visual + Pix Copia e Cola
- **Decision**: Persistir `pixCopyPaste` e `pixQrCodeBase64` em `PaymentTransaction`. Com `MERCADOPAGO_ACCESS_TOKEN`, usar `point_of_interaction.transaction_data.qr_code_base64` da API `/v1/payments`; em modo sandbox local, gerar o PNG Base64 com `qrcode.toDataURL(...)`.
- **Rationale**: Garante experiência completa (escaneamento por câmera + cópia em 1 clique) tanto em produção quanto em testes locais.

### 3. Assinatura HMAC-SHA256 & Idempotência de Webhook
- **Decision**: Validar o cabeçalho `x-signature` (`ts=...,v1=...`) usando HMAC-SHA256 com `MERCADOPAGO_WEBHOOK_SECRET` (comparação `timingSafeEqual`) e registrar `WebhookEvent` com `@@unique([provider, externalEventId])` antes de aplicar a transição do pedido via `PaymentOrderPort`.
- **Rationale**: Bloqueia webhooks forjados (`401`) e elimina processamento duplicado em retentativas (Princípio IV).
