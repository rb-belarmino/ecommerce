# Research: Painel Administrativo (/admin)

## 1. Controle de Acesso & Redirecionamento (`/admin` vs `/api/admin`)

- **Decision**: Reutilizar `getSessionUser()` e `requireAdmin()` de `src/modules/customers/infrastructure/auth-session.ts`.
  - Em **Server Components** (`src/app/(admin)/admin/layout.tsx`): se `getSessionUser()` for `null`, executar `redirect('/login?redirect=/admin')`; se `session.role !== 'ADMIN'`, renderizar página de acesso negado (`403`) em pt-BR com link de retorno para `/`.
  - Em **Route Handlers** (`/api/admin/**`): chamar `await requireAdmin()` no início de cada handler, retornando `401` quando não autenticado e `403` quando `role !== 'ADMIN'`.
- **Rationale**: A função `requireAdmin()` já existe e valida o cookie HMAC `auth_session` sem consultar o banco a cada requisição, mantendo consistência com `Spec 004`. Além disso, respeita a decisão da clarificação (Opção A).
- **Alternatives considered**: Criar `/admin/login` separado ou usar Next.js `middleware.ts` isolado (rejeitado para evitar duplicar fluxo de login e manter verificação explícita junto aos dados no servidor).

## 2. Reutilização de Casos de Uso & Invalidação de Cache do Catálogo

- **Decision**:
  - **Catálogo**: Reutilizar `CreateProductUseCase`, `CreateCategoryUseCase`, `CreateAttributeUseCase` e `generateVariantCombinations` (`src/modules/catalog/domain/variant-matrix.ts`), adicionando casos de uso de atualização (`UpdateProductUseCase`) e listagem administrativa (`ListAdminProductsUseCase`) com invalidação de cache via `revalidateTag('catalog', 'max')`.
  - **Estoque**: Reutilizar `AdjustStockUseCase` e `GetStockByVariantUseCase` (`src/modules/inventory/`), que já registram `StockMovement` e validam saldo não negativo dentro de transação.
  - **Pedidos**: Reutilizar `TransitionOrderStatusUseCase` (`src/modules/orders/`), estendendo o retorno para informar `requiresManualRefund: boolean` quando um pedido `PAID` ou `PROCESSING` é cancelado e possui pagamento aprovado (`PaymentTransaction.status === 'APPROVED'`).
  - **Cupons**: Estender `CouponRepositoryPort` e `PrismaCouponRepository` / `InMemoryCouponRepository` com `listAll()`, `findById()`, `create()`, `update()`.
- **Rationale**: Evita duplicação de lógica de negócio crítica (estoque, máquina de estados, descontos).
- **Alternatives considered**: Criar CRUD paralelo direto no Prisma dentro de `/api/admin/*` (violaria o Princípio I e duplicaria validações).

## 3. Geração da Matriz de Variantes no Formulário de Criação de Produto

- **Decision**: No formulário `/admin/products/new`, o operador escolhe entre **Produto Simples** (1 variante padrão) ou **Produto Variável** (seleciona atributos e valores disponíveis; o client calcula o produto cartesiano das combinações para preenchimento inline de SKU, preço, peso, dimensões e estoque inicial, permitindo remover linhas antes do envio para `POST /api/admin/products`).
- **Rationale**: Reaproveita o modelo de atributos/valores da Spec 001 e atende à clarificação (Opção A) com UX rápida para produtos com múltiplas cores/tamanhos.
- **Alternatives considered**: Salvar rascunho de produto antes de adicionar variantes uma a uma (rejeitado na clarificação).
