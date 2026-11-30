# Quickstart Validation Guide: Spec 010

## Pré-requisitos
```bash
npm install
npm run dev
```
Autenticar em `/login` com `admin@lojavariavel.com` / `Admin1234!`.

## Cenários de Validação

1. **Verificação automatizada:**
   ```bash
   npm run typecheck && npm run lint && npm test
   ```
2. **Inclusão & Upload (`/admin/products/new`):**
   - Criar categoria e atributo via modais rápidos (`+ Nova categoria`, `+ Novo atributo`).
   - Fazer upload de uma imagem (verificar retorno `/uploads/products/...` localmente ou URL Vercel Blob se token configurado) e validar preview.
   - Gerar matriz de variantes, aplicar preços/dimensões em massa, definir estoque inicial e salvar.
   - Confirmar exibição em `/admin/products` e `/products/[slug]`.
3. **Edição, Imagens & Estoque (`/admin/products/[productId]`):**
   - Editar preço, substituir/remover uma imagem gerenciada e salvar.
   - Ajustar estoque (`+5` com motivo) e confirmar atualização do saldo disponível.
4. **Exclusão:**
   - Excluir o produto de teste na tela de edição (com confirmação) e confirmar remoção da listagem, resposta 404 na vitrine e remoção do arquivo local em `public/uploads/products/`.
