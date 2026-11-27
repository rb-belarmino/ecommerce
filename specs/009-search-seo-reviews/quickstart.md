# Quickstart & Validation Guide: Spec 009

## Pré-requisitos
1. Aplicar a migration do modelo `ProductReview` no Neon:
   ```bash
   npx prisma migrate dev --name add_product_reviews
   ```

## Cenários de Validação

### 1. Busca & Ordenação (`/?q=&sort=`)
1. Digite um termo na barra de busca do cabeçalho (ex.: nome do produto ou SKU) e envie.
2. Confira que a URL vai para `/?q=...` exibindo apenas produtos `ACTIVE` compatíveis.
3. Alterne a ordenação entre **Mais recentes**, **Menor preço** e **Maior preço**.

### 2. Avaliações & Moderação
1. Acesse `/products/[slug]` autenticado como cliente e envie uma avaliação (1 a 5 estrelas + comentário).
2. Confirme que a nota média e a avaliação aparecem imediatamente na página.
3. Tente avaliar novamente o mesmo produto com o mesmo usuário → deve bloquear (`409`).
4. Acesse `/admin/reviews` como `ADMIN`, clique em **Ocultar** e confirme na página do produto que a avaliação deixou de aparecer.

### 3. SEO Dinâmico
1. Acesse `/sitemap.xml` e confirme que produtos e categorias ativos estão listados.
2. Acesse `/robots.txt` e confirme `Disallow: /admin`, `/api`, `/account`, `/cart`, `/checkout`, `/orders`.
3. Inspecione o HTML de `/products/[slug]` e confirme `<title>`, meta description, Open Graph e `<script type="application/ld+json">`.

### 4. Healthcheck & Testes
1. Acesse `GET /api/health` → deve retornar HTTP `200` com `{ "status": "ok", "database": "up" }`.
2. Execute:
   ```bash
   npx prisma generate && npx next typegen && npm run typecheck && npm run lint && npm test
   ```
