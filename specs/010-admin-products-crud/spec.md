# Feature Specification: CRUD Completo de Produtos no Painel Admin

**Feature Branch**: `010-admin-products-crud`  
**Created**: 2026-11-30  
**Status**: Approved  
**Input**: User description: "Spec 010 — CRUD Completo de Produtos no Painel Admin (/admin/products/new e /admin/products/[productId]) com upload de imagens via Vercel Blob (e fallback local), modais rápidos de categorias/atributos e exclusão protegida."

## Clarifications

### Session 2026-11-30

- Q: Qual provedor de armazenamento de imagens usar para upload? → A: Porta `ImageStoragePort` com `VercelBlobStorageAdapter` (`@vercel/blob`) ativo quando `BLOB_READ_WRITE_TOKEN` estiver definido, e `LocalImageStorageAdapter` (`public/uploads/products/`) como fallback automático em desenvolvimento local; além de aceitar URLs `https://...` e caminhos relativos `/...`.
- Q: Além da inclusão (`/admin/products/new`), edição e deleção fazem parte desta entrega? → A: Sim, incluir edição e ajuste de estoque (`/admin/products/[productId]`) e deleção (`DELETE /api/admin/products/[productId]`) na sequência.
- Q: Incluir criação rápida de categorias e atributos na tela de cadastro? → A: Sim, botões inline/modais `+ Nova categoria` e `+ Novo atributo` consumindo `POST /api/admin/categories` e `POST /api/admin/attributes`.
- Q: Na tela de edição (`/admin/products/[productId]`), o administrador deve poder também alterar/adicionar/remover imagens do produto? → A: Sim (Opção B) — incluir gerenciamento completo de `defaultImages` (upload via Vercel Blob/local ou URL, remoção, ordenação e definição de imagem principal) na edição e no `PATCH /api/admin/products/[productId]`.
- Q: Ao remover uma imagem na edição ou excluir um produto, deve apagar o arquivo correspondente no Vercel Blob / armazenamento local? → A: Sim (Opção A) — remover em modo *best-effort* via `ImageStoragePort.delete(url)` apenas arquivos gerenciados pelo storage (`/uploads/products/...` ou URLs do Vercel Blob), preservando URLs externas e ativos estáticos `/images/...`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Upload de Imagens com Vercel Blob & Fallback Local (Priority: P1)

Um Administrador faz upload de imagens de produto diretamente pelo painel administrativo sem depender de URLs externas, utilizando o endpoint `POST /api/admin/uploads` protegido por autenticação `ADMIN`. Em produção na Vercel (`BLOB_READ_WRITE_TOKEN`), o arquivo vai para o Vercel Blob; localmente, é salvo em `public/uploads/products/`.

**Independent Test**: Enviar uma imagem válida (`jpeg`, `png`, `webp` ou `svg`, até 4 MB) para `POST /api/admin/uploads` autenticado como `ADMIN` e confirmar retorno `201` com `{ url }`, além de rejeição (`401`/`403`) para não administradores e `400` para tipos/tamanhos inválidos.

**Acceptance Scenarios**:

1. **Given** um Administrador autenticado, **When** envia uma imagem válida para `POST /api/admin/uploads`, **Then** o sistema persiste a imagem no provedor ativo (Vercel Blob ou local) e retorna `{ url }` pronto para uso no formulário.
2. **Given** uma URL externa (`https://...`) ou caminho relativo (`/images/...`, `/uploads/...`), **When** submetido na criação de produto, **Then** o validador `imageInputSchema` aceita ambos os formatos.

---

### User Story 2 - Inclusão de Produtos Simples e Variáveis (`/admin/products/new`) (Priority: P1)

Um Administrador acessa `/admin/products/new` pelo botão `+ Novo Produto` para cadastrar produtos simples (variante única) ou variáveis (matriz cartesiana de atributos como Cor e Tamanho), definindo título, slug automático/editável, categoria, status (`DRAFT`, `ACTIVE`, `ARCHIVED`), descrição, imagens, SKU, preços (regular e promocional), dimensões/peso e estoque inicial, podendo ainda criar categorias e atributos rapidamente sem sair da tela.

**Independent Test**: Acessar `/admin/products/new`, criar uma categoria/atributo via modal rápido, fazer upload de uma imagem, gerar a matriz de variantes, preencher preços/dimensões/estoque inicial e salvar, verificando o produto na listagem `/admin/products` e na vitrine `/products/[slug]`.

**Acceptance Scenarios**:

1. **Given** um Administrador em `/admin/products/new`, **When** seleciona atributos e clica em gerar matriz de variantes, **Then** o formulário gera todas as combinações preservando valores já digitados e permitindo aplicar preço/dimensões em massa.
2. **Given** dados válidos submetidos, **When** envia para `POST /api/admin/products`, **Then** o produto é criado, o estoque inicial é registrado via `AdjustStockUseCase`, o cache `catalog` é invalidado e o usuário é redirecionado para `/admin/products`.

---

### User Story 3 - Edição, Ajuste de Estoque e Deleção (`/admin/products/[productId]`) (Priority: P2)

Um Administrador acessa `/admin/products/[productId]` pelo link `Editar / Estoque` da listagem para atualizar título, descrição, categoria, status, imagens padrão (`defaultImages` — incluindo novos uploads no Vercel Blob/local, remoção e reordenação) e preços/dimensões/ativação das variantes (`PATCH /api/admin/products/[productId]`), ajustar o estoque de cada variante com motivo obrigatório (`POST /api/admin/inventory/[variantId]/adjust`) ou excluir o produto (`DELETE /api/admin/products/[productId]`) mediante confirmação.

**Independent Test**: Abrir um produto existente em `/admin/products/[productId]`, alterar o preço de uma variante, ajustar o estoque (+5 unidades com motivo), e por fim excluir um produto de teste sem reservas ativas verificando que ele desaparece da listagem e retorna 404 na loja.

**Acceptance Scenarios**:

1. **Given** um Administrador na página de edição do produto, **When** altera dados do produto/variantes e salva, **Then** o sistema persiste via `PATCH /api/admin/products/[productId]` e invalida o cache do catálogo.
2. **Given** um produto sem reservas de estoque `ACTIVE`, **When** o Administrador confirma a exclusão, **Then** `DELETE /api/admin/products/[productId]` remove o produto, dispara limpeza *best-effort* das imagens gerenciadas no Vercel Blob/local e invalida o cache.
3. **Given** um produto com reserva de estoque `ACTIVE`, **When** o Administrador tenta excluir, **Then** o sistema bloqueia com `409 Conflict` orientando arquivar o produto (`ARCHIVED`).
4. **Given** uma imagem gerenciada (Vercel Blob ou `/uploads/products/`) removida durante a edição do produto, **When** `PATCH /api/admin/products/[productId]` conclui com sucesso, **Then** o sistema dispara a remoção *best-effort* do arquivo órfão sem bloquear a resposta em caso de falha do storage.
