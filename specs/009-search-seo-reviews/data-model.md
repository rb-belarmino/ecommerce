# Data Model: Busca, SEO, Avaliações & Observabilidade

## Prisma Schema Addition

### `ProductReview`
| Field | Type | Constraints / Notes |
|-------|------|---------------------|
| `id` | `String` | `@id @default(cuid())` |
| `productId` | `String` | FK -> `Product.id` (`onDelete: Cascade`) |
| `userId` | `String` | FK -> `User.id` (`onDelete: Cascade`) |
| `authorName` | `String` | Snapshot do nome do cliente no momento da avaliação |
| `rating` | `Int` | `1..5` (validado na entrada) |
| `title` | `String?` | Opcional, máx. 120 caracteres |
| `comment` | `String` | Obrigatório, 5..1000 caracteres |
| `isVerifiedPurchase` | `Boolean` | `@default(false)` — calculado no servidor via pedidos pagos/entregues |
| `isApproved` | `Boolean` | `@default(true)` — moderável pelo admin em `/admin/reviews` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |

- **Unique Constraint**: `@@unique([productId, userId])` (1 avaliação por cliente por produto).
- **Index**: `@@index([productId, isApproved, createdAt])`.

## Read Models / DTOs

### `ProductRatingSummary`
- `averageRating`: `number` (arredondado para 1 casa decimal; `0` se `totalReviews === 0`)
- `totalReviews`: `number` (apenas `isApproved === true`)
- `reviews`: `ProductReview[]`

### `HealthCheckResult`
- `status`: `'ok' | 'degraded'`
- `database`: `'up' | 'down'`
- `timestamp`: `string` (ISO 8601)
