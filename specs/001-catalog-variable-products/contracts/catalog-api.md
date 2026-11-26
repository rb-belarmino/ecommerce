# API Contracts: Catálogo & Produtos Variáveis (Spec 001)

**Feature**: `001-catalog-variable-products` | **Date**: 2026-11-26

Todos os endpoints validam entrada com **Zod** e retornam JSON padronizado `{ data, meta? }` em sucesso ou `{ error: { code, message, details? } }` em erro.

---

## 1. `GET /api/catalog/products`
Lista produtos ativos (`status = ACTIVE`) com paginação, filtro por categoria (incluindo subcategorias) e filtro por valores de atributos.

**Query Params (Zod)**:
- `categorySlug?: string`
- `attributeValues?: string` (lista separada por vírgula de slugs ou IDs de `AttributeValue`, ex.: `azul,tamanho-m`)
- `page?: number` (default `1`, min `1`)
- `pageSize?: number` (default `12`, max `48`)

**Response `200 OK`**:
```json
{
  "data": [
    {
      "id": "prod_1",
      "title": "Camiseta Básica Algodão",
      "slug": "camiseta-basica-algodao",
      "category": { "id": "cat_1", "name": "Camisetas", "slug": "camisetas" },
      "primaryImage": { "url": "/images/camiseta.jpg", "altText": "Camiseta" },
      "isAvailable": true,
      "priceSummary": {
        "mode": "FROM",
        "minEffectivePriceCents": 7990,
        "hasPromo": true
      }
    }
  ],
  "meta": { "page": 1, "pageSize": 12, "total": 1, "totalPages": 1 }
}
```

---

## 2. `GET /api/catalog/products/[slug]`
Retorna os detalhes completos do Produto Pai, seus atributos disponíveis, matriz de variantes (SKUs) e estado inicial de seleção para a PDP.

**Response `200 OK`**:
```json
{
  "data": {
    "id": "prod_1",
    "title": "Camiseta Básica Algodão",
    "slug": "camiseta-basica-algodao",
    "description": "...",
    "isAvailable": true,
    "autoSelectVariantId": null,
    "priceSummary": { "mode": "FROM", "minEffectivePriceCents": 7990, "hasPromo": true },
    "defaultImages": [{ "id": "img_1", "url": "...", "altText": "...", "isPrimary": true }],
    "attributes": [
      {
        "id": "attr_cor",
        "name": "Cor",
        "slug": "cor",
        "displayType": "COLOR_SWATCH",
        "values": [{ "id": "val_azul", "value": "Azul", "slug": "azul", "colorHex": "#1E40AF" }]
      }
    ],
    "variants": [
      {
        "id": "var_1",
        "sku": "CAM-AZU-M",
        "priceCents": 8990,
        "promoPriceCents": 7990,
        "effectivePriceCents": 7990,
        "isAvailable": true,
        "attributeValueIds": ["val_azul", "val_m"],
        "images": []
      }
    ]
  }
}
```
- **Errors**: `404 NOT_FOUND` se produto não existir ou não estiver `ACTIVE`.

---

## 3. `POST /api/catalog/products`
Cria um Produto Pai com suas Variantes (SKUs) e imagens de forma atômica.

**Body (Zod)**:
- `title`, `slug`, `description`, `categoryId`, `status`
- `defaultImages[]`: `{ url, altText?, sortOrder?, isPrimary? }`
- `variants[]` (min 1): `{ sku, priceCents, promoPriceCents?, weightGrams, heightCm, widthCm, lengthCm, isActive?, attributeValueIds[], images[]? }`

**Errors**:
- `400 VALIDATION_ERROR`: `promoPriceCents >= priceCents`, dimensões `<= 0`, lista de variantes vazia.
- `409 CONFLICT`: `slug` duplicado, `sku` duplicado ou combinação de atributos duplicada no mesmo produto (`combinationKey`).

---

## 4. `GET /api/catalog/categories` & `POST /api/catalog/categories`
Lista árvore/lista de categorias ativas e cria novas categorias validando `slug` único e `parentId` válido.

## 5. `GET /api/catalog/attributes` & `POST /api/catalog/attributes`
Lista atributos globais com seus `AttributeValue`s e permite cadastrar novos atributos/valores.
