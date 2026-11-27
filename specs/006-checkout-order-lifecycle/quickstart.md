# Quickstart Validation: Checkout & Pedidos (Spec 006)

1. `npx prisma migrate dev --name add_orders`
2. `npm run typecheck && npm run lint && npm test`
3. Adicionar item ao carrinho → ir para `/cart` → clicar em Finalizar Compra (`/checkout`) → preencher contato/endereço, calcular frete, finalizar e testar o card pós-compra em `/orders/[orderNumber]`.
