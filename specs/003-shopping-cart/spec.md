# Feature Specification: Carrinho de Compras

**Feature Branch**: `003-shopping-cart`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Spec 003: Carrinho de Compras para visitante e autenticado, validação de estoque em tempo real, merge de carrinho no login e cálculo de subtotal."

## Clarifications

### Session 2026-11-26

- Q: Quando um item já adicionado ao carrinho fica sem estoque ou é desativado antes da compra, como o carrinho deve tratá-lo? → A: Manter visível com alerta "Indisponível", excluir do subtotal comprável e bloquear o avanço para o checkout até remoção ou ajuste.
- Q: Após o comprador clicar em "Adicionar ao Carrinho" na página do produto (PDP), qual deve ser o comportamento da interface? → A: Permanecer na PDP com confirmação visual + atalho "Ver carrinho" e contador atualizado no cabeçalho.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Adicionar Variantes ao Carrinho e Gerenciar Quantidades (Priority: P1)

Um comprador seleciona uma variante (SKU) na página do produto, adiciona ao carrinho de compras, visualiza o resumo do carrinho (itens com nome do produto, atributos selecionados, SKU, preço unitário atual e imagem) e altera quantidades ou remove itens vendo o subtotal atualizado imediatamente.

**Why this priority**: É a funcionalidade central do carrinho que conecta a escolha de produtos variáveis (Spec 001) à intenção de compra.

**Independent Test**: Pode ser testada acessando a página de um produto variável, selecionando uma variante disponível, clicando em "Adicionar ao Carrinho" e depois acessando a página/gaveta do carrinho para incrementar, decrementar e remover o item.

**Acceptance Scenarios**:

1. **Given** uma variante ativa e com estoque disponível, **When** o comprador clica em "Adicionar ao Carrinho" com quantidade 1, **Then** o item é adicionado ao carrinho, o contador do cabeçalho é atualizado e o subtotal reflete o preço efetivo vigente da variante.
2. **Given** um carrinho que já contém 1 unidade do SKU X, **When** o comprador adiciona mais 2 unidades do mesmo SKU X, **Then** os itens são consolidados em uma única linha com quantidade 3 (não criando linhas duplicadas para o mesmo SKU).
3. **Given** um item no carrinho com quantidade 2, **When** o comprador altera a quantidade para 1 ou clica em remover, **Then** o subtotal e a contagem total de itens são recalculados imediatamente.

---

### User Story 2 - Validar Estoque e Preço Vigente em Tempo Real (Priority: P2)

Ao adicionar itens, alterar quantidades ou visualizar o carrinho, o sistema valida a disponibilidade real da variante junto ao estoque (Spec 002) e os preços vigentes do catálogo (Spec 001), impedindo quantidades acima do saldo disponível e sinalizando caso algum item já no carrinho tenha ficado indisponível ou sofrido redução de estoque.

**Why this priority**: Evita frustração no checkout garantindo que o comprador veja disponibilidade e preços reais antes de iniciar o pagamento.

**Independent Test**: Pode ser testada tentando adicionar 10 unidades de um SKU que possui apenas 3 disponíveis (recebendo rejeição clara) e reduzindo posteriormente o estoque de um item já presente no carrinho para verificar a sinalização visual na tela do carrinho.

**Acceptance Scenarios**:

1. **Given** um SKU com 3 unidades disponíveis em estoque, **When** o comprador tenta adicionar 4 unidades (ou somar 2 + 2), **Then** o sistema bloqueia a operação informando o limite máximo disponível (3 unidades).
2. **Given** um item previamente adicionado ao carrinho cujo estoque caiu para 0 ou a variante foi desativada, **When** o comprador abre o carrinho, **Then** o item permanece visível sinalizado como "Indisponível", é excluído do cálculo do subtotal comprável e bloqueia o avanço para o checkout até ser removido ou ajustado.

---

### User Story 3 - Persistência para Visitante e Mesclagem ao Autenticar (Priority: P3)

Um visitante anônimo mantém seu carrinho preservado entre recarregamentos de página através de um identificador de sessão; caso posteriormente faça login (Spec 004), o sistema mescla os itens do carrinho anônimo com o carrinho salvo da conta autenticada respeitando os limites de estoque disponível.

**Why this priority**: Permite navegação e montagem de pedido sem exigir cadastro prévio e prepara o contrato limpo de mesclagem para a Spec 004 (Autenticação).

**Independent Test**: Pode ser testada adicionando itens em uma sessão de visitante, recarregando a página (confirmando persistência) e executando a operação de mesclagem para um usuário autenticado que já possuía itens em seu carrinho, validando soma de quantidades limitada ao estoque disponível.

**Acceptance Scenarios**:

1. **Given** um carrinho de visitante com 2 unidades do SKU A e um carrinho de usuário autenticado com 1 unidade do SKU A e 1 do SKU B, **When** a mesclagem é executada no login, **Then** o carrinho autenticado resultante contém 3 unidades do SKU A (limitado ao saldo disponível) e 1 unidade do SKU B, e o carrinho anônimo é encerrado/limpo.

---

### Edge Cases

- **Quantidade zero ou negativa**: Alterar a quantidade de um item para `0` remove o item do carrinho; quantidades negativas ou não inteiras devem ser rejeitadas.
- **Carrinho vazio**: Exibir estado vazio amigável com atalho de retorno ao catálogo.
- **Mesclagem excedendo estoque**: Se a soma das quantidades do carrinho visitante + autenticado ultrapassar o estoque disponível do SKU, a quantidade mesclada deve ser ajustada ao teto disponível (`min(soma, disponível)`) sem falhar o login.
- **Mudança de preço após adição**: O carrinho deve sempre calcular o subtotal com base no preço efetivo vigente no catálogo (não em preço antigo cacheado no cliente).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST associar cada carrinho a um visitante anônimo (por token/sessão de carrinho) ou a um cliente autenticado (`customerId`), mantendo os itens persistidos no servidor.
- **FR-002**: Cada item do carrinho MUST referenciar uma `variantId` (SKU) e quantidade inteira positiva, consolidando adições repetidas do mesmo SKU em um único item.
- **FR-003**: O sistema MUST validar disponibilidade e saldo em estoque antes de adicionar ou atualizar a quantidade de qualquer SKU no carrinho, rejeitando quantidades acima do disponível.
- **FR-004**: Ao consultar o carrinho, o sistema MUST hidratar os dados atuais de produto, variante, atributos selecionados, imagem e preço efetivo vigente, sinalizando itens que se tornaram indisponíveis ou com quantidade acima do estoque atual.
- **FR-005**: O sistema MUST calcular e retornar a contagem total de unidades e o subtotal em centavos dos itens válidos do carrinho.
- **FR-006**: O sistema MUST expor uma operação de mesclagem (`merge`) que transfira itens de um carrinho anônimo para o carrinho de um `customerId`, respeitando o teto de estoque disponível por SKU e limpando o carrinho anônimo ao final.
- **FR-007**: A interface da loja MUST exibir um indicador atualizado de quantidade de itens no cabeçalho, permitir adicionar a variante selecionada diretamente da PDP (permanecendo na PDP com confirmação visual e atalho "Ver carrinho") e oferecer uma página dedicada `/carrinho` para gestão dos itens.

### Key Entities *(include if feature involves data)*

- **Cart**: Carrinho de compras persistido (`id`, `sessionToken` único opcional, `customerId` opcional, `status` `ACTIVE` / `CONVERTED` / `MERGED`, `createdAt`, `updatedAt`).
- **CartItem**: Item do carrinho (`id`, `cartId`, `variantId`, `quantity`, `createdAt`, `updatedAt`; único por `(cartId, variantId)`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Compradores conseguem adicionar uma variante da PDP ao carrinho e visualizar a confirmação visual em menos de 1 segundo.
- **SC-002**: 100% das tentativas de adicionar ou atualizar quantidades acima do saldo disponível em estoque são bloqueadas com mensagem informando o limite.
- **SC-003**: 100% dos cálculos de subtotal e contagem de itens permanecem exatos em centavos após adições, atualizações, remoções e mesclagens.

## Assumptions

- **Autenticação na Spec 004**: Como o módulo de clientes/login será implementado na Spec 004, nesta Spec 003 o campo `customerId` no carrinho será modelado como identificador string opcional (sem FK rígida bloqueante ainda) e a operação `merge` ficará pronta como caso de uso e endpoint para ser chamada no login na Spec 004.
- **Sessão do visitante**: O identificador do carrinho anônimo é gerenciado via cookie HTTP-only seguro no servidor, sem exigir login para montar o carrinho.
- **Frete e Cupons**: O cálculo de frete (Melhor Envio / Correios) e cupons de desconto serão adicionados na Spec 005 sobre o carrinho/checkout.
