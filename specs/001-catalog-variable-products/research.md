# Research: Catálogo & Produtos Variáveis (Spec 001)

**Feature**: `001-catalog-variable-products` | **Date**: 2026-11-26

## Decisões Técnicas

### 1. Unicidade de Combinação de Atributos por Produto Pai (`combinationKey`)
- **Decision**: Adicionar um campo `combinationKey` (string canônica gerada a partir dos `attributeValueId` ordenados alfabeticamente e unidos por `|`, ou `"default"` para variante única sem atributos) na tabela `ProductVariant`, com índice único composto `@@unique([productId, combinationKey])`.
- **Rationale**: Em bancos relacionais, uma tabela de junção `ProductVariantAttributeValue` não impede por si só que duas variantes distintas do mesmo produto recebam exatamente os mesmos valores de atributo. A `combinationKey` garante integridade no nível do PostgreSQL (FR-005), mesmo sob requisições concorrentes.
- **Alternatives considered**: Validar apenas em memória na aplicação (rejeitado por risco de *race condition*).

### 2. Representação Monetária em Centavos (`Int`)
- **Decision**: Armazenar `priceCents` e `promoPriceCents` como inteiros (`Int` em centavos de BRL).
- **Rationale**: Elimina erros de arredondamento de ponto flutuante e simplifica cálculos futuros de carrinho, cupons, frete e integração com o Mercado Pago.
- **Alternatives considered**: `Decimal` do PostgreSQL (rejeitado por exigir conversão constante para JS `number`/strings na UI e regras de domínio).

### 3. Arquitetura Modular (Ports & Adapters) e Extensão para Spec 002
- **Decision**: Estruturar `src/modules/catalog/` com camadas explícitas:
  - `domain/`: Entidades, resolvedor de matriz de variantes (cálculo de combinações válidas, preço resumido "A partir de R$ X" vs único, fallback de imagens) e validações de negócio puras.
  - `ports/`: `CatalogRepositoryPort` e `VariantAvailabilityPort` (contrato que na Spec 001 verifica `variant.isActive`, e na Spec 002 será implementado consultando saldo real de estoque).
  - `application/`: Casos de uso (`ListProductsUseCase`, `GetProductDetailUseCase`, `CreateCategoryUseCase`, `CreateAttributeUseCase`, `CreateProductUseCase`).
  - `infrastructure/`: `PrismaCatalogRepository`, `ActiveStatusAvailabilityAdapter`.
- **Rationale**: Atende integralmente ao Princípio I da Constitution, mantendo o domínio testável em memória sem banco de dados e desacoplado do Next.js.
- **Alternatives considered**: Queries Prisma diretamente em Server Components / Route Handlers (rejeitado por violar o Princípio I).

### 4. Stack de Testes & Validação
- **Decision**: **Vitest** para testes unitários (regras de domínio e matriz de variantes com repositórios in-memory) e testes de integração de casos de uso/APIs, aliado a **Zod** para validação de entrada nas fronteiras e **TypeScript `strict: true`**.
- **Rationale**: Feedback sub-segundo para regras de domínio e compatibilidade nativa com TypeScript e Next.js App Router.
- **Alternatives considered**: Jest (rejeitado por maior complexidade de configuração ESM com Next.js + Prisma).

### 5. Conexão PostgreSQL (Neon) + Prisma
- **Decision**: Configurar `prisma/schema.prisma` com `DATABASE_URL` (pooled) e `DIRECT_URL` (direct connection para migrations) e singleton global de `PrismaClient` em `src/shared/infrastructure/prisma.ts`.
- **Rationale**: Padrão recomendado para Neon + Next.js, evitando criação excessiva de conexões durante hot-reload em desenvolvimento.
- **Alternatives considered**: Driver HTTP puro sem Prisma (rejeitado pela decisão de arquitetura da Constitution).
