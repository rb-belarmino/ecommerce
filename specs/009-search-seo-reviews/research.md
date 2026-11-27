# Research: Busca, SEO, Avaliações & Observabilidade

## 1. Busca & Ordenação no Catálogo (`?q=` & `?sort=`)
- **Decision**: Estender `ListProductsFilter` com `query?: string` e `sort?: 'newest' | 'price_asc' | 'price_desc'`.
  - No `PrismaCatalogRepository.listActiveProducts`: aplicar filtro `OR` case-insensitive (`title`, `description`, `variants.some.sku`) quando `query` estiver presente.
  - Para ordenação por preço (`price_asc` / `price_desc`), ordenar em memória ou via preço mínimo efetivo da variante ativa (`promoPriceCents ?? priceCents`) mantendo paginação consistente após ordenação.
- **Rationale**: Reutiliza a grade e os filtros da home `/` (`?q=...&sort=...&attributes=...`) sem criar infraestrutura externa desnecessária.

## 2. Avaliações (`ProductReview`) & Compra Verificada
- **Decision**: Criar `src/modules/reviews/` seguindo Ports & Adapters, com `ProductReview` persistido no PostgreSQL (`@@unique([productId, userId])`).
  - Publicação imediata (`isApproved: true`) conforme clarificação, com `VerifiedPurchasePort` consultando pedidos do cliente nos status `PAID`, `PREPARING`, `SHIPPED` ou `DELIVERED` contendo alguma variante do produto.
  - Moderação reativa em `/admin/reviews` alternando `isApproved`.
- **Rationale**: Desacopla `reviews` de `orders` e evita duplicidade de avaliações por cliente no mesmo produto.

## 3. SEO Dinâmico (`Metadata`, JSON-LD, `sitemap.ts`, `robots.ts`)
- **Decision**: Usar API nativa do Next.js App Router:
  - `generateMetadata` em `/`, `/categories/[slug]` e `/products/[slug]`.
  - `<script type="application/ld+json">` em `/products/[slug]` com `@type: "Product"`, `offers` (preço mínimo ativo + `availability`), e `aggregateRating` apenas quando `totalReviews > 0`.
  - `src/app/sitemap.ts` (`MetadataRoute.Sitemap`) e `src/app/robots.ts` (`MetadataRoute.Robots`) usando `NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'`.

## 4. Observabilidade & Healthcheck
- **Decision**: Criar `src/shared/infrastructure/logger.ts` emitindo JSON estruturado (`level`, `event`, `timestamp`, `context`) com redação recursiva para chaves sensíveis (`password`, `passwordHash`, `token`, `accessToken`, `secret`, `authorization`, `cookie`).
- `GET /api/health` executa `SELECT 1` via Prisma: retorna `200` `{ status: 'ok', database: 'up', timestamp }` ou `503` `{ status: 'degraded', database: 'down', timestamp }`.
