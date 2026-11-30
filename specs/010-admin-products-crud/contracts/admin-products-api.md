# API Contracts: Spec 010 — Admin Products CRUD & Uploads

Todos os endpoints abaixo exigem sessão autenticada com `role === 'ADMIN'` (`requireAdmin()`), retornando `401` (não autenticado) ou `403` (sem permissão).

## `POST /api/admin/uploads`
- **Content-Type:** `multipart/form-data` com campo `file` (`File`).
- **Validações:**
  - MIME permitidos: `image/jpeg`, `image/png`, `image/webp`, `image/svg+xml`.
  - Tamanho máximo: `4 MB` (`4 * 1024 * 1024` bytes).
- **Resposta `201 Created`:**
  ```json
  { "url": "https://...public.blob.vercel-storage.com/products/uuid.webp" }
  ```
  *(Em dev sem `BLOB_READ_WRITE_TOKEN`: `{ "url": "/uploads/products/uuid.webp" }`)*

## `POST /api/admin/products`
- **Body:** `createProductSchema` + `variants[i].initialStock` (`number` inteiro `>= 0`, opcional).
- **Comportamento:** Cria produto/variantes, aplica `AdjustStockUseCase` para cada variante com `initialStock > 0`, invalida tag `catalog` e retorna `201 Created` com `Product`.

## `PATCH /api/admin/products/[productId]`
- **Body:** `adminProductUpdateSchema` (incluindo `defaultImages` opcional).
- **Comportamento:** Atualiza produto, variantes existentes e (se fornecido) substitui `defaultImages`, disparando limpeza *best-effort* via `ImageStoragePort.delete()` para imagens gerenciadas removidas. Invalida tag `catalog` e retorna `200 OK` com `Product`.

## `DELETE /api/admin/products/[productId]`
- **Comportamento:** Executa `DeleteProductUseCase`.
  - `404 Not Found` se produto não existir;
  - `409 Conflict` se houver reserva de estoque `ACTIVE`;
  - `200 OK` com `{ "deleted": true }`, limpeza *best-effort* de imagens gerenciadas e `revalidateTag('catalog')`.
