# Data Model: Carrinho de Compras (Spec 003)

**Feature**: `003-shopping-cart` | **Date**: 2026-11-26

## Diagrama de Entidades

```mermaid
erDiagram
    Cart ||--o{ CartItem : "contains"
    ProductVariant ||--o{ CartItem : "referenced by"
```

## Entidades e Regras

### 1. `Cart`
- `id`: `String` (`@id @default(cuid())`)
- `sessionToken`: `String?` (`@unique`, token do cookie HTTP-only para visitante)
- `customerId`: `String?` (`@index`, identificador do cliente quando autenticado na Spec 004)
- `status`: `Enum CartStatus (ACTIVE, CONVERTED, MERGED)` (default `ACTIVE`)
- `createdAt`, `updatedAt`: `DateTime`
- Índices: `@@index([customerId, status])`

### 2. `CartItem`
- `id`: `String` (`@id @default(cuid())`)
- `cartId`: `String` (FK -> `Cart`, `onDelete: Cascade`)
- `variantId`: `String` (FK -> `ProductVariant`, `onDelete: Cascade`)
- `quantity`: `Int` (`> 0`)
- `createdAt`, `updatedAt`: `DateTime`
- Constraint: `@@unique([cartId, variantId])` (garante consolidação de SKUs repetidos)
