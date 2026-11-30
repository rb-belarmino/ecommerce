# Data Model: Spec 010 — CRUD Completo de Produtos no Painel Admin

Nenhuma alteração no `prisma/schema.prisma` é necessária — os modelos `Product`, `ProductVariant`, `ProductImage`, `Category`, `Attribute`, `AttributeValue`, `StockItem` e `StockReservationItem` já atendem todos os requisitos.

## Contratos de Domínio & Validação

### `ImageStoragePort` (`src/modules/catalog/ports/image-storage.port.ts`)
- `upload({ fileName: string, mimeType: string, bytes: Uint8Array }): Promise<{ url: string }>`
- `delete(url: string): Promise<void>` — remove apenas URLs gerenciadas pelo próprio adaptador (ignora URLs externas e `/images/...`).

### `imageInputSchema` (`src/modules/catalog/domain/validators.ts`)
- `url`: aceita `https?://...` ou caminho relativo iniciando com `/` (ex.: `/images/products/...`, `/uploads/products/...`).
- `altText`: `string | null | undefined`
- `sortOrder`: `number` inteiro `>= 0` (padrão `0`)
- `isPrimary`: `boolean` (padrão `false`)

### `adminProductUpdateSchema` (`src/modules/admin/domain/validators.ts`)
Estende os campos existentes (`title`, `description`, `status`, `categoryId`, `variants`) com:
- `defaultImages`: `Array<imageInputSchema>` opcional. Quando enviado, substitui as imagens padrão (`variantId: null`) do produto.

### Regras de Exclusão (`DeleteProductUseCase`)
1. Se o produto não existir → `CatalogError('NOT_FOUND')` (`404`).
2. Se existir qualquer `StockReservationItem` com `reservation.status === 'ACTIVE'` para alguma variante do produto → `CatalogError('CONFLICT')` (`409`).
3. Caso contrário → remove `Product` (cascateando `ProductVariant`, `ProductImage`, `StockItem`, `StockMovement`, `CartItem`) e dispara limpeza *best-effort* das URLs de imagens gerenciadas.
