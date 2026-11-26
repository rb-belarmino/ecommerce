# Research: Carrinho de Compras (Spec 003)

**Feature**: `003-shopping-cart` | **Date**: 2026-11-26

## Decisões Técnicas

### 1. Sessão Anônima via Cookie HTTP-Only (`cart_session`)
- **Decision**: Gerenciar a sessão do carrinho de visitante com um cookie HTTP-only (`cart_session`, `SameSite=Lax`, `Path=/`, `maxAge=30 dias`) gerado no servidor com `crypto.randomUUID()` apenas quando o primeiro item é adicionado (evitando criar carrinhos vazios no banco a cada visita).
- **Rationale**: Mantém segurança contra XSS, evita poluir o PostgreSQL (Neon) com carrinhos vazios de crawlers e garante persistência entre reloads.

### 2. Desacoplamento entre `cart`, `catalog` e `inventory` via `CartVariantLookupPort`
- **Decision**: Definir `CartVariantLookupPort` em `src/modules/cart/ports/cart-variant-lookup.port.ts` para buscar em lote (`findVariantsByIds(variantIds)`) os dados atuais de catálogo (título do produto, slug, atributos, imagem, `isActive`, preço efetivo) e disponibilidade real de estoque (via `InventoryAvailabilityAdapter`), retornando um DTO enxuto para hidratação do carrinho.
- **Rationale**: Cumpre os Princípios I e V da Constitution, evitando que o domínio do carrinho acesse diretamente tabelas internas de catálogo ou estoque e eliminando queries N+1 no Neon.

### 3. Cálculo Puro de Subtotal & Tratamento de Itens Indisponíveis
- **Decision**: Implementar `hydrateAndCalculateCart` como função pura em `src/modules/cart/domain/cart-calculator.ts`. Itens cujo SKU ficou inativo ou com `availableQuantity <= 0` recebem `status: 'UNAVAILABLE'` e **não** entram no `subtotalCents` comprável; itens cujo estoque reduziu abaixo da quantidade no carrinho recebem `status: 'EXCEEDS_STOCK'` (`maxAvailable`). Se houver qualquer item `UNAVAILABLE` ou `EXCEEDS_STOCK`, `canCheckout` é `false`.
- **Rationale**: Garante testabilidade unitária 100% determinística em centavos e atende à clarificação da Spec 003.

### 4. Mesclagem Idempotente no Login (`MergeCartsUseCase`)
- **Decision**: Ao mesclar um carrinho `sessionToken` para um `customerId`, consolidar as quantidades por `variantId` limitando ao estoque disponível (`Math.min(guestQty + customerQty, available)`), marcar o carrinho anônimo como `MERGED` dentro de transação no Prisma e retornar o carrinho autenticado atualizado.
- **Rationale**: Prepara o ponto exato de integração para a Spec 004 (Autenticação) sem falhar caso a soma exceda o estoque.
