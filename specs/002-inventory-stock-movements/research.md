# Research: Gestão de Estoque & Movimentações (Spec 002)

**Feature**: `002-inventory-stock-movements` | **Date**: 2026-11-26

## Decisões Técnicas

### 1. Controle de Concorrência Sem Overselling e Sem Deadlock
- **Decision**: Executar reservas multi-SKU dentro de `prisma.$transaction` ordenando os itens por `variantId` ascendente e aplicando `UPDATE` condicional atômico no PostgreSQL (`WHERE ("onHand" - "reserved") >= quantity`).
- **Rationale**: Ordenar os `variantId` elimina deadlocks entre transações concorrentes que reservam os mesmos SKUs em ordens diferentes; o `UPDATE` condicional atômico no PostgreSQL garante que no máximo 1 transação consiga reservar a última unidade, mesmo sob 20+ requisições simultâneas (SC-001). Se qualquer item retornar `0` linhas afetadas, a transação sofre rollback completo (SC-002).
- **Alternatives considered**: Ler saldo em JS e depois atualizar (rejeitado por *race condition* clássica de *check-then-act*).

### 2. Idempotência por `referenceId`
- **Decision**: Tornar `StockReservation.referenceId` único (`@unique`). Ao chamar `reserve`, se já existir uma `StockReservation` com `status = ACTIVE` para o mesmo `referenceId` (e não expirada), retorná-la sem alterar `reserved`.
- **Rationale**: Previne duplicação de bloqueio em retries de rede ou cliques duplos no checkout.

### 3. Liberação Híbrida de Reservas Expiradas
- **Decision**: Antes de tentar novas reservas sobre um conjunto de `variantIds` (ou ao consultar disponibilidade), liberar atomicamente reservas `ACTIVE` cujo `expiresAt <= now()` relacionadas àqueles SKUs, além de expor `POST /api/inventory/reservations/expire` para limpeza em lote.
- **Rationale**: Não exige daemon/worker dedicado na infraestrutura Next.js/Neon e garante que reservas expiradas nunca bloqueiem compras reais.

### 4. Integração Desacoplada com Spec 001 (Catálogo) + Invalidação de Cache
- **Decision**: Implementar `InventoryAvailabilityAdapter` satisfazendo `VariantAvailabilityPort` da Spec 001, com suporte a consulta em lote (`getAvailabilityDetails(variants)`) para evitar N+1 queries no Neon e retornar `{ isAvailable, availableQuantity, isLowStock }` para o aviso `"Restam X unidades"` na PDP. Injetar `CacheInvalidatorPort` (`revalidateTag('catalog')`) nos casos de uso de estoque quando o saldo disponível cruzar `0 ↔ >0`.
- **Rationale**: Mantém o domínio de estoque 100% desacoplado do Next.js (`next/cache`) e o catálogo 100% desacoplado das tabelas internas de inventário (Princípio I e V da Constitution).
