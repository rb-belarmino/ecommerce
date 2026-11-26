# Quickstart Validation: Catálogo & Produtos Variáveis (Spec 001)

**Feature**: `001-catalog-variable-products` | **Date**: 2026-11-26

## Pré-requisitos
- Node.js 20+ e npm
- Banco PostgreSQL (Neon) configurado em `.env` (`DATABASE_URL` e `DIRECT_URL`)

## Comandos de Setup e Validação

1. **Instalar dependências e gerar Prisma Client**:
   - `npm install`
   - `npx prisma migrate dev`
   - `npx prisma db seed`
2. **Rodar verificação de tipos, lint e testes automatizados**:
   - `npx tsc --noEmit`
   - `npm run lint`
   - `npm test` (suíte Vitest: testes unitários de matriz de variantes + integração)
3. **Subir aplicação local**:
   - `npm run dev`

## Cenários de Validação Ponta-a-Ponta

1. **Vitrine e Filtros**: Acessar `/` e `/categoria/camisetas`; confirmar exibição do produto pai com `"A partir de R$ ..."` e filtragem por atributo (ex.: Cor = Azul).
2. **Seleção Dinâmica na PDP**: Acessar `/produto/camiseta-basica-algodao`; confirmar que inicia sem seleção e com botão de compra desabilitado; selecionar Cor + Tamanho e validar atualização de SKU, preço, imagem (ou fallback do produto pai) e disponibilidade.
3. **Combinação Inativa / Indisponível**: Selecionar uma cor onde um dos tamanhos está inativo; validar que o tamanho indisponível fica bloqueado/indicado visualmente.
4. **Produto Sem Variantes Ativas**: Acessar produto publicado com todas as variantes inativas; confirmar badge `"Indisponível"` na vitrine e botão desabilitado na PDP.
5. **Integridade de Cadastro**: Via `POST /api/catalog/products`, validar rejeição `409` para SKU duplicado ou combinação duplicada de atributos e `400` para `promoPriceCents >= priceCents`.
