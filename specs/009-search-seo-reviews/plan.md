# Implementation Plan: Busca, SEO, Avaliações & Observabilidade

**Branch**: `009-search-seo-reviews` | **Date**: 2026-11-26 | **Spec**: [spec.md](file:///Users/rodrigobelarmino/Documents/DEV/ecommerce/specs/009-search-seo-reviews/spec.md)

**Input**: Feature specification from `/specs/009-search-seo-reviews/spec.md`

## Summary

Implementar os quatro pilares finais da loja: (1) busca textual e ordenação (`newest`, `price_asc`, `price_desc`) integradas ao catálogo na home `/?q=...&sort=...`; (2) módulo `src/modules/reviews/` (Ports & Adapters) com modelo `ProductReview` no Prisma, validação Zod, verificação automática de compra confirmada, exibição na página `/products/[slug]` e moderação em `/admin/reviews`; (3) SEO dinâmico com `generateMetadata`, JSON-LD `Product`, `src/app/sitemap.ts` e `src/app/robots.ts`; e (4) observabilidade com `GET /api/health` e logger estruturado com redação de segredos em `src/shared/infrastructure/logger.ts`.

## Technical Context

**Language/Version**: TypeScript 5 (`strict: true`), Node.js 20+, Next.js 16 (App Router)  
**Primary Dependencies**: Next.js (`Metadata`, `MetadataRoute`), Prisma ORM 7, Zod, Tailwind CSS  
**Storage**: PostgreSQL (Neon) via Prisma ORM — nova tabela `ProductReview` (migration `add_product_reviews`)  
**Testing**: Vitest (testes unitários de busca/ordenação, avaliações/moderação/compra verificada e redação do logger)  
**Target Platform**: Web (SSR/ISR + Route Handlers)  
**Project Type**: Fullstack web application  
**Performance Goals**: Busca e listagem de reviews < 250ms; `sitemap.xml` gerado dinamicamente com cache/revalidação  
**Constraints**: Rotas, query params (`?q=`, `?sort=`) e código em inglês; textos e mensagens de erro em pt-BR; redação obrigatória de segredos no logger  
**Scale/Scope**: Storefront público + `/admin/reviews`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Princípio I (Ports & Adapters)**: `src/modules/reviews/` separa domínio (`entities`, `errors`, `validators`), ports (`ReviewRepositoryPort`, `VerifiedPurchasePort`) e infraestrutura (`PrismaReviewRepository`, `InMemoryReviewRepository`, `OrderModuleVerifiedPurchaseAdapter`). **PASS**
- **Princípio II (Integridade Transacional & Snapshot Imutável)**: `ProductReview` possui constraint `@@unique([productId, userId])` no PostgreSQL impedindo duplicidade em concorrência. **PASS**
- **Princípio III (Testes & Qualidade por Spec)**: Testes unitários para busca/ordenação em `catalog`, envio/duplicidade/compra verificada/moderação em `reviews`, e redação de segredos no logger. **PASS**
- **Princípio IV (Segurança, Validação & Idempotência)**: Zod em todas as entradas; `requireAuth()` no envio de review; `requireAdmin()` na moderação em `/api/admin/reviews*` e `/admin/reviews`; `GET /api/health` não vaza stack traces ou segredos. **PASS**
- **Princípio V (Incremental Spec-a-Spec & Idioma)**: Rotas (`/api/products/[slug]/reviews`, `/api/admin/reviews`, `/api/health`, `/sitemap.xml`, `/robots.txt`) e query params (`q`, `sort`) em inglês; UI/erros em pt-BR. **PASS**

## Project Structure

### Documentation (this feature)

```text
specs/009-search-seo-reviews/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── search-reviews-health-api.md
└── tasks.md
```

### Source Code (repository root)

```text
prisma/schema.prisma                        # + model ProductReview
src/
├── shared/infrastructure/logger.ts         # Structured JSON logger with secret redaction
├── modules/
│   ├── catalog/                            # + query?: string, sort?: 'newest' | 'price_asc' | 'price_desc'
│   └── reviews/
│       ├── domain/{entities,errors,validators}.ts
│       ├── ports/{review-repository,verified-purchase}.port.ts
│       ├── application/{create-review,list-product-reviews,list-admin-reviews,moderate-review}.use-case.ts
│       └── infrastructure/{in-memory-review.repository,prisma-review.repository,order-verified-purchase.adapter,reviews-container,http-error}.ts
├── app/
│   ├── robots.ts                           # Disallow /admin, /api, /account, /cart, /checkout, /orders
│   ├── sitemap.ts                          # Dynamic sitemap with active categories & products
│   ├── (storefront)/
│   │   ├── layout.tsx (ou header)          # Search bar submitting to /?q=...
│   │   ├── page.tsx                        # Supports ?q= and ?sort=
│   │   └── products/[slug]/page.tsx        # Dynamic Metadata, Product JSON-LD, Review section
│   ├── (admin)/admin/
│   │   ├── layout.tsx                      # + link "Avaliações" (/admin/reviews)
│   │   └── reviews/page.tsx                # Moderation table (approve / hide)
│   └── api/
│       ├── health/route.ts                 # GET /api/health (200 / 503)
│       ├── products/[slug]/reviews/route.ts
│       └── admin/reviews/
│           ├── route.ts
│           └── [reviewId]/route.ts
tests/unit/
└── search-reviews-observability/
    └── spec009.test.ts
```

**Structure Decision**: Manter arquitetura modular Ports & Adapters com `src/modules/reviews/` isolado, estender `catalog` para busca/ordenação e centralizar o logger estruturado em `src/shared/infrastructure/logger.ts`.

## Complexity Tracking

Nenhuma violação da Constitution identificada.
