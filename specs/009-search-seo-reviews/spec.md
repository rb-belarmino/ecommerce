# Feature Specification: Busca, SEO, Avaliações & Observabilidade

**Feature Branch**: `009-search-seo-reviews`  
**Created**: 2026-11-26  
**Status**: Draft  
**Input**: User description: "Spec 009 — Busca na vitrine, SEO dinâmico (metadata, sitemap, robots, dados estruturados), avaliações de produtos com moderação administrativa e observabilidade (logs estruturados e healthcheck)."

## Clarifications

### Session 2026-11-26

- Q: Who should be allowed to submit a product review, and should new reviews appear immediately or wait for admin approval? → A: Qualquer cliente autenticado pode avaliar com publicação imediata (`isApproved = true`); exibe selo "Compra verificada" quando houver pedido pago/entregue e o administrador pode ocultar/aprovar posteriormente em `/admin/reviews`.
- Q: Where should storefront search results be displayed when a user searches for a product? → A: Barra de busca no cabeçalho da loja enviando para `/?q=...`, reutilizando a grade principal e os filtros combinados de categoria, atributos e ordenação na própria home.
- Q: Which sorting options should be available alongside product search and catalog filtering on the storefront? → A: Mais recentes (padrão), Menor preço e Maior preço.
- Q: Should a customer be allowed to edit or delete their own product review after submitting it? → A: Após enviada, a avaliação não pode ser editada ou excluída pelo cliente (apenas moderada pelo administrador em `/admin/reviews`).
- Q: What information should the public `GET /api/health` endpoint return? → A: Apenas `status` (`ok` ou `degraded`), `database` (`up` ou `down`) e `timestamp`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Busca de Produtos na Vitrine (Priority: P1)

Um visitante ou cliente digita um termo na barra de busca da loja (ex.: nome do produto, parte da descrição ou SKU) e é direcionado para os resultados correspondentes, podendo combinar a busca com filtros de categoria, atributos e ordenação (relevância, menor preço, maior preço).

**Why this priority**: Com o crescimento do catálogo, a navegação apenas por categorias não é suficiente; a busca é o principal ponto de descoberta para usuários com intenção de compra definida.

**Independent Test**: Pode ser testado buscando por um termo presente no título ou SKU de um produto ativo e verificando que apenas produtos `ACTIVE` compatíveis aparecem, enquanto produtos `DRAFT` ou `ARCHIVED` não são exibidos.

**Acceptance Scenarios**:

1. **Given** produtos ativos e inativos cadastrados no catálogo, **When** o visitante busca por um termo (ex.: "Camiseta"), **Then** apenas produtos com status `ACTIVE` correspondentes ao termo são exibidos com paginação.
2. **Given** uma busca sem resultados correspondentes, **When** a página de busca carrega, **Then** o sistema exibe estado vazio amigável em pt-BR com sugestão de limpar filtros ou explorar categorias.

---

### User Story 2 - Avaliações de Produtos & Moderação (Priority: P2)

Um cliente autenticado envia uma avaliação (nota de 1 a 5 estrelas, título opcional e comentário) na página de um produto; a página do produto exibe a nota média consolidada, a contagem de avaliações aprovadas e os comentários, enquanto o Administrador pode moderar (ocultar/aprovar) avaliações pelo painel `/admin`.

**Why this priority**: Prova social (avaliações reais) aumenta a conversão da loja e a moderação evita spam ou conteúdo abusivo.

**Independent Test**: Pode ser testado enviando uma avaliação como cliente autenticado, verificando a atualização da média de notas na página do produto e testando ocultar/aprovar a avaliação pelo painel `/admin`.

**Acceptance Scenarios**:

1. **Given** um cliente autenticado na página de um produto ativo, **When** envia uma avaliação com nota entre 1 e 5 e comentário, **Then** a avaliação é registrada e passa a compor a média e a listagem do produto (marcando selo de compra verificada caso o cliente possua pedido pago/entregue contendo o produto).
2. **Given** um cliente que já avaliou o mesmo produto, **When** tenta enviar uma segunda avaliação duplicada para o mesmo produto, **Then** o sistema bloqueia a duplicidade (ou orienta sobre avaliação já registrada) preservando 1 avaliação por cliente por produto.
3. **Given** um Administrador no painel `/admin`, **When** oculta ou aprova uma avaliação, **Then** a listagem pública e a média exibida na página do produto refletem imediatamente apenas as avaliações visíveis/aprovadas.

---

### User Story 3 - SEO Dinâmico, Sitemap & Dados Estruturados (Priority: P3)

Mecanismos de busca e pré-visualizações sociais acessam a vitrine, categorias e páginas de produtos encontrando metadados dinâmicos (título, descrição, Open Graph e URL canônica), dados estruturados de produto (preço, disponibilidade, marca/avaliação), além de `sitemap.xml` atualizado com produtos/categorias ativos e `robots.txt` bloqueando indexação de áreas privadas.

**Why this priority**: Garante indexação orgânica correta das páginas públicas de venda sem expor rotas operacionais ou dados de pedidos de clientes.

**Independent Test**: Pode ser testado requisitando as rotas de `sitemap.xml`, `robots.txt` e inspecionando os metadados/JSON-LD da página de um produto ativo.

**Acceptance Scenarios**:

1. **Given** produtos e categorias ativos no catálogo, **When** um rastreador acessa `sitemap.xml`, **Then** o documento lista as URLs públicas da vitrine, categorias ativas e produtos ativos (excluindo rascunhos/arquivados).
2. **Given** o arquivo `robots.txt`, **When** consultado, **Then** permite rastreamento da vitrine pública e bloqueia `/admin`, `/api`, `/account`, `/cart`, `/checkout` e `/orders`.
3. **Given** uma página de produto ativo (`/products/[slug]`), **When** renderizada, **Then** inclui metadados dinâmicos específicos do produto e marcação estruturada (`Product` JSON-LD) com preço e disponibilidade.

---

### User Story 4 - Observabilidade & Healthcheck (Priority: P4)

A equipe operacional monitora a saúde da aplicação através de um endpoint de verificação (`/api/health`) que valida conectividade com o banco de dados, enquanto eventos críticos (criação de pedido, processamento de webhook de pagamento, falhas de frete e ações administrativas) geram logs estruturados sem expor segredos ou dados sensíveis.

**Why this priority**: Permite detectar indisponibilidades rapidamente em produção e diagnosticar incidentes sem vazamento de tokens ou senhas.

**Independent Test**: Pode ser testado consultando `/api/health` (verificando retorno `200` quando saudável ou `503` em falha de banco) e validando nos testes unitários que o logger estruturado mascara campos sensíveis.

**Acceptance Scenarios**:

1. **Given** a aplicação e o banco de dados operacionais, **When** um monitor consulta `GET /api/health`, **Then** o sistema retorna status `200` com indicador de saúde (`ok`) e status do banco.
2. **Given** uma falha de conexão com o banco de dados no healthcheck, **When** `GET /api/health` é consultado, **Then** retorna `503` sem expor stack trace ou string de conexão.

---

### Edge Cases

- O que acontece quando um usuário envia uma nota fora do intervalo `1..5` ou comentário vazio/curto demais? O sistema rejeita com erro de validação claro em pt-BR.
- O que acontece quando um visitante não autenticado tenta enviar uma avaliação? O sistema exige autenticação (`401`) e orienta o login na interface.
- O que acontece se a busca receber caracteres especiais ou espaços extras? A consulta normaliza o termo com segurança sem quebrar a listagem.
- O que acontece quando um produto não possui nenhuma avaliação visível? A média é exibida como `0` (ou "Sem avaliações ainda") e o JSON-LD omite `aggregateRating` para evitar dados inválidos em buscadores.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a storefront header search bar submitting to `/?q=...` that searches `ACTIVE` products (matching product title, description, or variant SKU) combined with existing category, attribute, and sorting filters (`newest`, `price_asc`, `price_desc`).
- **FR-002**: System MUST allow any authenticated customer to submit one immutable review per product (`rating` integer `1..5`, optional `title`, required `comment`) with immediate visibility (`isApproved = true`), automatically flagging `isVerifiedPurchase` when the customer has a `PAID`/`PREPARING`/`SHIPPED`/`DELIVERED` order containing that product.
- **FR-003**: System MUST display the average rating, total visible review count, and visible reviews list on `/products/[slug]`, and MUST provide administrative moderation in `/admin/reviews` (approve/hide reviews).
- **FR-004**: System MUST generate dynamic SEO metadata (`title`, `description`, `openGraph`, canonical URL) and `Product` structured data (JSON-LD) on `/products/[slug]` and metadata on `/categories/[slug]` and `/`.
- **FR-005**: System MUST expose dynamic `sitemap.xml` (including active categories and active products) and `robots.txt` (disallowing `/admin`, `/api`, `/account`, `/cart`, `/checkout`, `/orders`).
- **FR-006**: System MUST expose `GET /api/health` returning only `{ status: 'ok' | 'degraded', database: 'up' | 'down', timestamp }` (`200` healthy / `503` degraded) and provide a structured logger utility that redacts sensitive fields (tokens, passwords, secrets) across critical modules.
- **FR-007**: System MUST keep all routes, API paths, query params, and code identifiers in English while displaying all storefront and admin UI text and error messages in pt-BR.

### Key Entities *(include if feature involves data)*

- **ProductReview**: Avaliação de cliente vinculada a `Product` e `User`, com `rating` (1..5), `title`, `comment`, `isVerifiedPurchase`, `isApproved` (moderação) e timestamps.
- **ProductRatingSummary**: Resumo calculado com `averageRating`, `totalReviews` e distribuição de notas visíveis.
- **HealthCheckResult**: Estado da aplicação (`ok` | `degraded`), timestamp e status do banco de dados.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Busca textual retorna apenas produtos `ACTIVE` compatíveis e suporta paginação e filtros combinados nos testes automatizados.
- **SC-002**: Avaliações garantem unicidade por `(productId, userId)`, validação de nota `1..5`, cálculo exato da média apenas sobre avaliações aprovadas e moderação protegida por `ADMIN` (`401`/`403` para não-admins).
- **SC-003**: `sitemap.xml`, `robots.txt` e `/api/health` respondem com contratos válidos nos testes e build.
- **SC-004**: Logger estruturado mascara chaves sensíveis (`password`, `token`, `secret`, `authorization`) em 100% dos testes unitários.

## Assumptions

- Avaliações são criadas por clientes autenticados e ficam aprovadas por padrão (`isApproved = true`) para agilidade na loja, podendo ser ocultadas pelo Administrador em `/admin/reviews` (moderação reativa).
- A busca textual inicial utiliza consulta case-insensitive no PostgreSQL (título, descrição e SKU das variantes), sem necessidade de infraestrutura externa de busca (ex.: Elasticsearch) neste estágio.
- A URL base para `sitemap.xml`, `robots.txt` e URLs canônicas utiliza `NEXT_PUBLIC_APP_URL` (com fallback para `http://localhost:3000` em desenvolvimento).
