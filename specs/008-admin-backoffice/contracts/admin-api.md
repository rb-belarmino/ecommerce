# API Contracts: Painel Administrativo (`/api/admin/*`)

> Todos os endpoints abaixo exigem sessão autenticada com `role === 'ADMIN'`:
> - Sem sessão válida → `401 Unauthorized` (`{ "error": "Autenticação necessária." }`)
> - Sessão com `role !== 'ADMIN'` → `403 Forbidden` (`{ "error": "Acesso restrito a administradores." }`)

---

## 1. Dashboard Overview

### `GET /api/admin/dashboard`
Retorna `AdminDashboardSummary`:
```json
{
  "ordersByStatus": {
    "PENDING_PAYMENT": 2,
    "PAID": 4,
    "PROCESSING": 1,
    "SHIPPED": 3,
    "DELIVERED": 10,
    "CANCELLED": 1
  },
  "paidRevenueCents": 184500,
  "lowStockThreshold": 5,
  "lowStockVariants": [
    {
      "variantId": "...",
      "sku": "CAM-AZ-P",
      "productId": "...",
      "productTitle": "Camiseta Básica",
      "availableQuantity": 2,
      "reservedQuantity": 1
    }
  ]
}
```

---

## 2. Catálogo & Estoque

### `GET /api/admin/products?search=&status=&page=1&limit=20`
Lista produtos (incluindo `DRAFT` e `ARCHIVED`) com contagem de variantes e estoque consolidado.

### `POST /api/admin/products`
Cria produto simples ou variável com matriz de variantes e estoque inicial.

### `GET /api/admin/products/[productId]`
Retorna dados completos do produto + variantes + saldos de estoque para edição.

### `PATCH /api/admin/products/[productId]`
Atualiza dados do produto (`title`, `description`, `status`, `categoryId`) e propriedades de variantes existentes (`priceCents`, `weightGrams`, `heightCm`, `widthCm`, `lengthCm`, `isActive`).

### `POST /api/admin/categories`
Cria categoria (`name`, `slug?`).

### `POST /api/admin/attributes`
Cria atributo e valores iniciais (`name`, `displayType`, `values`).

### `POST /api/admin/inventory/[variantId]/adjust`
Ajuste manual de estoque (`delta: number` diferente de 0, `reason: string` obrigatório).
- Retorna `200` com saldo atualizado (`availableQuantity`, `reservedQuantity`).
- Retorna `409` se `availableQuantity + delta < 0`.

---

## 3. Pedidos

### `GET /api/admin/orders?status=&search=&page=1&limit=20`
Lista pedidos da loja com filtro por `OrderStatus` e busca por `orderNumber` ou nome/e-mail do cliente.

### `GET /api/admin/orders/[orderNumber]`
Retorna detalhe completo do pedido (itens, endereço, transações de pagamento, status, rastreio e flag `requiresManualRefund`).

### `PATCH /api/admin/orders/[orderNumber]/status`
Executa transição de status via `TransitionOrderStatusUseCase`:
```json
{
  "targetStatus": "SHIPPED",
  "trackingCode": "BR123456789XY",
  "reason": "Despachado via Correios"
}
```
- `SHIPPED` exige `trackingCode` não vazio (`400` se ausente).
- `CANCELLED` em pedido `PAID` ou `PROCESSING` restaura o estoque atomicamente e retorna `requiresManualRefund: true` quando houver pagamento `APPROVED`.
- Transição inválida pela máquina de estados → `409 Conflict`.

---

## 4. Cupons

### `GET /api/admin/coupons`
Lista todos os cupons ordenados do mais recente para o mais antigo, com `usedCount`.

### `POST /api/admin/coupons`
Cria novo cupom (`code`, `type`, `value`, `minOrderCents?`, `maxUses?`, `expiresAt?`, `isActive?`). Retorna `409` se `code` já existir.

### `PATCH /api/admin/coupons/[couponId]`
Atualiza regras ou `isActive` de um cupom existente.
