# Quickstart Validation: Pagamentos & Webhooks (Spec 007)

1. `npx prisma migrate dev --name add_payments`
2. `npm run typecheck && npm run lint && npm test`
3. Abrir `/orders/[orderNumber]` de um pedido `PENDING_PAYMENT`, clicar em **Pagar com Pix** (ver QR Code + Copia e Cola) ou **Pagar com Cartão / Boleto**, e testar a confirmação via webhook/botão sandbox verificando mudança para `PAID`.
