# Quickstart Validation: Clientes, Autenticação & Endereços (Spec 004)

1. `npx prisma migrate dev --name add_customers_auth`
2. `npm run db:seed`
3. `npm run typecheck && npm run lint && npm test`
4. Testar em `/cadastro`, `/login`, `/conta` (criação de endereços e troca de endereço padrão) e verificar preservação do carrinho ao logar.
