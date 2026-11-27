# Quickstart & Validation Guide: Spec 008 — Painel Administrativo (/admin)

## Pré-requisitos
1. Banco Neon configurado em `.env` (`DATABASE_URL`) com as migrations das Specs 001–007 aplicadas.
2. Usuário administrador existente no banco (`User.role = 'ADMIN'`). Em desenvolvimento, você pode promover um usuário existente via Prisma Studio (`npx prisma studio`) ou script de seed.

## Cenários de Validação

### 1. RBAC e Proteção de Rotas
1. Em janela anônima (sem login), acesse `/admin` → deve redirecionar para `/login?redirect=/admin`.
2. Faça login com um usuário `CUSTOMER` e acesse `/admin` → deve exibir tela de **Acesso restrito** (`403`) em pt-BR.
3. Chame `GET /api/admin/dashboard` sem cookie (`401`) e com cookie `CUSTOMER` (`403`).
4. Faça login com usuário `ADMIN` e acesse `/admin` → deve exibir KPIs de pedidos por status, faturamento pago e lista de variantes com estoque baixo.

### 2. Gestão de Produto Variável & Ajuste de Estoque
1. Acesse `/admin/products/new`.
2. Crie um produto variável selecionando atributos (ex.: Cor e Tamanho), confira a matriz gerada automaticamente, preencha SKUs/preços/dimensões/estoque inicial e salve.
3. Abra o produto recém-criado em `/admin/products/[productId]`, faça um ajuste manual de estoque (`+5`, motivo `"Reposição de estoque"`) e confirme o novo saldo.
4. Verifique na vitrine (`/`) que o produto aparece publicado com o estoque atualizado.

### 3. Gestão de Pedidos & Cancelamento
1. Acesse `/admin/orders`, filtre por `PAID` e abra um pedido pago.
2. Avance o status para `PROCESSING` ("Em preparação").
3. Avance para `SHIPPED` informando um código de rastreio (ex.: `BR999888777BR`).
4. Confira em `/orders/[orderNumber]` que o cliente vê o status atualizado e o código de rastreio.
5. Teste cancelar um pedido elegível informando motivo e confirme que o estoque dos itens foi devolvido e o alerta de estorno no Mercado Pago é exibido caso o pedido estivesse pago.

### 4. Gestão de Cupons
1. Acesse `/admin/coupons` e crie um cupom (ex.: `ADMIN15`, 15% de desconto).
2. Aplique-o em `/cart` ou `/checkout` e valide o desconto.
3. Desative o cupom no painel e confirme que a validação em `/api/coupons/validate` passa a rejeitá-lo.

## Verificação Automatizada
```bash
npm run typecheck && npm run lint && npm test
```
