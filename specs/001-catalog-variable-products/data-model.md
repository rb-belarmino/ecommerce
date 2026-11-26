# Data Model: Catálogo & Produtos Variáveis (Spec 001)

**Feature**: `001-catalog-variable-products` | **Date**: 2026-11-26

## Diagrama de Entidades

```mermaid
erDiagram
    Category ||--o{ Category : "parent / children"
    Category ||--o{ Product : "contains"
    Product ||--o{ ProductVariant : "has SKUs"
    Product ||--o{ ProductImage : "has default images"
    ProductVariant ||--o{ ProductImage : "has variant images"
    Attribute ||--o{ AttributeValue : "has options"
    ProductVariant ||--o{ ProductVariantAttributeValue : "defined by"
    AttributeValue ||--o{ ProductVariantAttributeValue : "used in"
```

## Entidades e Regras

### 1. `Category`
- `id`: `String` (CUID/UUID)
- `name`: `String` (obrigatório, min 2 chars)
- `slug`: `String` (`@unique`, formato kebab-case)
- `description`: `String?`
- `parentId`: `String?` (auto-relacionamento para hierarquia)
- `isActive`: `Boolean` (default `true`)
- `createdAt`, `updatedAt`: `DateTime`

### 2. `Attribute`
- `id`: `String`
- `name`: `String` (ex.: "Cor", "Tamanho", "Voltagem")
- `slug`: `String` (`@unique`)
- `displayType`: `Enum (TEXT, COLOR_SWATCH)` (default `TEXT`)
- `createdAt`, `updatedAt`: `DateTime`

### 3. `AttributeValue`
- `id`: `String`
- `attributeId`: `String` (FK -> `Attribute`)
- `value`: `String` (ex.: "Azul", "M", "220V")
- `slug`: `String`
- `colorHex`: `String?` (opcional, usado quando `displayType = COLOR_SWATCH`)
- Constraint: `@@unique([attributeId, slug])`
- Regra de exclusão: Bloqueada se existir qualquer `ProductVariantAttributeValue` referenciando este registro.

### 4. `Product` (Produto Pai)
- `id`: `String`
- `title`: `String` (obrigatório)
- `slug`: `String` (`@unique`)
- `description`: `String`
- `status`: `Enum (DRAFT, ACTIVE, ARCHIVED)` (default `DRAFT`)
- `categoryId`: `String` (FK -> `Category`)
- `createdAt`, `updatedAt`: `DateTime`

### 5. `ProductVariant` (Unidade Vendável / SKU)
- `id`: `String`
- `productId`: `String` (FK -> `Product`, `onDelete: Cascade`)
- `sku`: `String` (`@unique` globalmente)
- `combinationKey`: `String` (gerado deterministicamente: IDs de `AttributeValue` ordenados separados por `|`, ou `"default"` quando sem atributos)
- `priceCents`: `Int` (> 0)
- `promoPriceCents`: `Int?` (se informado: `> 0` e `< priceCents`)
- `weightGrams`: `Int` (> 0)
- `heightCm`: `Int` (> 0)
- `widthCm`: `Int` (> 0)
- `lengthCm`: `Int` (> 0)
- `isActive`: `Boolean` (default `true`)
- `createdAt`, `updatedAt`: `DateTime`
- Constraints:
  - `@@unique([productId, combinationKey])` (FR-005)
  - `@@index([productId, isActive])`

### 6. `ProductVariantAttributeValue`
- `variantId`: `String` (FK -> `ProductVariant`, `onDelete: Cascade`)
- `attributeValueId`: `String` (FK -> `AttributeValue`, `onDelete: Restrict`)
- `@@id([variantId, attributeValueId])`

### 7. `ProductImage`
- `id`: `String`
- `productId`: `String` (FK -> `Product`, `onDelete: Cascade`)
- `variantId`: `String?` (FK -> `ProductVariant`, `onDelete: Cascade` — null quando pertence ao Produto Pai)
- `url`: `String`
- `altText`: `String?`
- `sortOrder`: `Int` (default `0`)
- `isPrimary`: `Boolean` (default `false`)

## Regras Derivadas de Domínio (Sem Persistência Redundante)
- **Preço Resumido do Produto Pai**: Calculado sobre as variantes com `isActive = true`, usando `promoPriceCents ?? priceCents` como preço efetivo:
  - Se houver 0 variantes ativas → produto exibido com badge `"Indisponível"`.
  - Se todas as variantes ativas tiverem o mesmo preço efetivo → `"R$ X"`.
  - Se houver preços efetivos distintos → `"A partir de R$ X"` (menor preço efetivo ativo).
- **Fallback de Imagens**: Se `variant.images.length > 0`, usa as imagens da variante ordenadas por `sortOrder`; caso contrário, usa as imagens do Produto Pai (`variantId === null`).
- **Auto-seleção na PDP**: Se o produto possuir apenas 1 variante ativa e nenhum atributo (produto simples), ela já inicia selecionada; se possuir múltiplos atributos/combinações, inicia sem seleção obrigando escolha explícita.
