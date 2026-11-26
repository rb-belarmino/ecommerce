# API Contracts: Carrinho de Compras (Spec 003)

**Feature**: `003-shopping-cart` | **Date**: 2026-11-26

Todos os endpoints validam entrada com **Zod** e retornam `{ data }` ou `{ error: { code, message, details? } }`.

---

## 1. `GET /api/cart`
Retorna o carrinho ativo da sessão atual (ou carrinho vazio padrão se ainda não houver sessão) com todos os itens hidratados, preços vigentes e subtotal calculado.

**Response `200 OK`**:
```json
{
  "data": {
    "id": "cart_1",
    "items": [
      {
        "variantId": "var_1",
        "sku": "CAM-AZU-P",
        "productTitle": "Camiseta Básica Algodão",
        "productSlug": "camiseta-basica-algodao",
        "attributesSummary": "Cor: Azul · Tamanho: P",
        "imageUrl": "...",
        "quantity": 2,
        "unitPriceCents": 7990,
        "lineTotalCents": 15980,
        "availableQuantity": 3,
        "status": "AVAILABLE"
      }
    ],
    "totalItems": 2,
    "subtotalCents": 15980,
    "hasUnavailableItems": false,
    "canCheckout": true
  }
}
```

## 2. `POST /api/cart/items`
Adiciona `quantity` unidades de `variantId` ao carrinho (consolidando se já existir). Cria cookie `cart_session` se necessário.
- **Body (Zod)**: `{ variantId: string, quantity: number }` (`quantity` inteiro `> 0`)
- **Errors**: `400 VALIDATION_ERROR`, `404 NOT_FOUND`, `409 INSUFFICIENT_STOCK` (informa limite disponível).

## 3. `PATCH /api/cart/items/[variantId]`
Atualiza a quantidade do item. Se `quantity === 0`, remove o item do carrinho.
- **Body (Zod)**: `{ quantity: number }` (`quantity` inteiro `>= 0`)
- **Errors**: `400 VALIDATION_ERROR`, `409 INSUFFICIENT_STOCK`.

## 4. `DELETE /api/cart/items/[variantId]`
Remove o item do carrinho e retorna o carrinho recalculado.

## 5. `POST /api/cart/merge`
Mescla o carrinho anônimo atual (`sessionToken` do cookie) para o carrinho do `customerId`, respeitando teto de estoque disponível.
- **Body (Zod)**: `{ customerId: string }`
