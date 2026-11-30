# Research: Spec 010 — CRUD Completo de Produtos no Painel Admin

## 1. Armazenamento de Imagens (Vercel Blob + Fallback Local)

- **Decision:** Definir a porta `ImageStoragePort` (`upload` e `delete`) em `src/modules/catalog/ports/image-storage.port.ts` com dois adaptadores: `VercelBlobStorageAdapter` (`@vercel/blob`) quando `BLOB_READ_WRITE_TOKEN` estiver definido e `LocalImageStorageAdapter` (`public/uploads/products/`) como fallback em desenvolvimento.
- **Rationale:** O deploy será na Vercel, onde o sistema de arquivos serverless é somente leitura/efêmero. O Vercel Blob entrega imagens via CDN global da Vercel com setup mínimo (`BLOB_READ_WRITE_TOKEN`), e o fallback local permite desenvolver e testar sem dependências externas.
- **Alternatives considered:** UploadThing (mais cota gratuita para alto tráfego, porém exige conta separada e FileRouter; descartado por ora dado o baixo fluxo previsto) e armazenamento apenas local (incompatível com produção na Vercel).

## 2. Limpeza *Best-Effort* de Arquivos Órfãos

- **Decision:** Ao remover imagens gerenciadas na edição (`PATCH`) ou excluir um produto (`DELETE`), disparar `ImageStoragePort.delete(url)` em modo *best-effort* (`try/catch` com log de aviso), atuando apenas em URLs do nosso Vercel Blob (`*.public.blob.vercel-storage.com`) ou caminhos locais `/uploads/products/...`.
- **Rationale:** Preserva a cota de 1 GB do plano Hobby do Vercel Blob sem risco de quebrar a resposta HTTP caso o arquivo já tenha sido removido ou seja uma URL externa/estática (`/images/products/...`).
- **Alternatives considered:** Deleção síncrona bloqueante (risco de falha parcial após commit no banco) ou não deletar arquivos (desperdício de cota).

## 3. Edição de Imagens Padrão (`defaultImages`) em Produtos Existentes

- **Decision:** Estender `adminProductUpdateSchema` e `UpdateProductInput` com `defaultImages?: Array<{ url, altText, sortOrder, isPrimary }>` substituindo a coleção de imagens padrão (`variantId: null`) dentro de `prisma.$transaction`, e calcular as URLs removidas para limpeza *best-effort*.
- **Rationale:** Permite adicionar novas fotos via upload/URL, reordenar, trocar a imagem principal e remover fotos antigas sem recriar o produto.
- **Alternatives considered:** Endpoints separados por imagem (maior complexidade de sincronização de estado na UI).

## 4. Proteção contra Exclusão com Reservas Ativas

- **Decision:** `DeleteProductUseCase` consulta `repository.hasActiveStockReservation(productId)` antes de chamar `repository.deleteProduct(productId)`. Se houver reserva `ACTIVE`, lança `CatalogError('CONFLICT', ...)` orientando arquivar (`ARCHIVED`).
- **Rationale:** Impede que um produto com checkout em andamento tenha suas variantes e reservas removidas em cascata no banco.
- **Alternatives considered:** Soft-delete obrigatório (já atendido pelo status `ARCHIVED`, mas o admin também precisa poder excluir cadastros de teste ou errados sem reservas).
