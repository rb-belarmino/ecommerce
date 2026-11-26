# Quickstart Validation: Gestão de Estoque & Movimentações (Spec 002)

**Feature**: `002-inventory-stock-movements` | **Date**: 2026-11-26

## Setup e Validação

1. `npx prisma migrate dev --name add_inventory`
2. `npm run db:seed`
3. `npm run typecheck && npm run lint && npm test`

## Cenários Ponta-a-Ponta

1. **Disponibilidade na PDP**: Acessar produto com variante de estoque baixo (`<= lowStockThreshold`) e confirmar exibição de `"Restam X unidades"`; variante com estoque `0` aparece indisponível.
2. **Reserva Concorrente**: Disparar reservas concorrentes para a última unidade via `POST /api/inventory/reservations`; apenas 1 sucede (`201`) e as demais recebem `409 INSUFFICIENT_STOCK`.
3. **Idempotência**: Repetir `POST /api/inventory/reservations` com o mesmo `referenceId`; retorna a reserva existente sem debitar novamente.
4. **Confirmar & Estornar**: Chamar `/confirm` e depois `/refund`; conferir extrato em `GET /api/inventory/[variantId]`.
