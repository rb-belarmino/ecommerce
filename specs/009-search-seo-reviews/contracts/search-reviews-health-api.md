# API Contracts: Busca, Avaliações, SEO & Observabilidade

## 1. Avaliações na Vitrine

### `GET /api/products/[slug]/reviews`
Retorna resumo e lista de avaliações aprovadas do produto ativo:
```json
{
  "averageRating": 4.8,
  "totalReviews": 12,
  "reviews": [
    {
      "id": "rev_...",
      "authorName": "Ana Silva",
      "rating": 5,
      "title": "Excelente tecido",
      "comment": "Caimento ótimo e entrega rápida.",
      "isVerifiedPurchase": true,
      "createdAt": "2026-11-26T22:00:00.000Z"
    }
  ]
}
```

### `POST /api/products/[slug]/reviews`
Exige sessão autenticada (`401` se anônimo).
Body:
```json
{
  "rating": 5,
  "title": "Muito bom",
  "comment": "Recomendo pela qualidade do acabamento."
}
```
- `201 Created`: retorna a avaliação criada (`isVerifiedPurchase` calculado no servidor).
- `409 Conflict`: cliente já avaliou este produto.

---

## 2. Moderação Administrativa de Avaliações

### `GET /api/admin/reviews?approved=`
Exige `ADMIN` (`401`/`403`). Lista avaliações com título/slug do produto.

### `PATCH /api/admin/reviews/[reviewId]`
Exige `ADMIN` (`401`/`403`).
Body:
```json
{
  "isApproved": false
}
```
Retorna `200` com a avaliação atualizada.

---

## 3. Healthcheck

### `GET /api/health`
Público.
- Saudável (`200`): `{ "status": "ok", "database": "up", "timestamp": "..." }`
- Degradado (`503`): `{ "status": "degraded", "database": "down", "timestamp": "..." }`
