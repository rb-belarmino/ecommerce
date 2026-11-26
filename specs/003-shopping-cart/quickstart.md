# Quickstart Validation: Carrinho de Compras (Spec 003)

**Feature**: `003-shopping-cart` | **Date**: 2026-11-26

## Setup e Validação

1. `npx prisma migrate dev --name add_cart`
2. `npm run typecheck && npm run lint && npm test`

## Cenários Ponta-a-Ponta

1. **Adicionar pela PDP**: Selecionar Cor/Tamanho em `/produto/camiseta-basica-algodao`, clicar em "Adicionar ao Carrinho", verificar toast/banner com atalho "Ver carrinho" e badge do cabeçalho atualizado.
2. **Gestão em `/carrinho`**: Incrementar/decrementar quantidade, testar limite de estoque e remoção de item.
3. **Persistência**: Recarregar a página e confirmar que os itens permanecem salvos no servidor.
