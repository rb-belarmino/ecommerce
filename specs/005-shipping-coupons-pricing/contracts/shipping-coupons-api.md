# API Contracts: Frete & Cupons (Spec 005)

## 1. `POST /api/shipping/quote`
Calcula cotações de frete consultando Melhor Envio e Correios em paralelo e deduplicando serviços equivalentes pelo menor preço.
- **Body (Zod)**: `{ postalCode: string, items: Array<{ variantId: string, quantity: number }> }`
- **Response `200 OK`**:
```json
{
  "data": {
    "destinationPostalCode": "01001000",
    "quotes": [
      {
        "provider": "MELHOR_ENVIO",
        "serviceCode": "PAC",
        "serviceName": "PAC",
        "priceCents": 1890,
        "deliveryDays": 5
      }
    ]
  }
}
```
- **Errors**: `400 VALIDATION_ERROR` (CEP inválido), `502 SHIPPING_UNAVAILABLE` (se todos os provedores falharem).

## 2. `POST /api/coupons/validate`
Valida um cupom contra o `subtotalCents` dos produtos.
- **Body (Zod)**: `{ code: string, subtotalCents: number }`
- **Response `200 OK`**:
```json
{
  "data": {
    "code": "BEMVINDO10",
    "type": "PERCENTAGE",
    "value": 10,
    "discountCents": 799
  }
}
```
- **Errors**: `400 VALIDATION_ERROR` / `404 NOT_FOUND` / `422 COUPON_INVALID` (expirado, esgotado, valor mínimo não atingido).
