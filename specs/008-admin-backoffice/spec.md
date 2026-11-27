# Feature Specification: Painel Administrativo (/admin)

**Feature Branch**: `008-admin-backoffice`  
**Created**: 2026-11-26  
**Status**: Draft  
**Input**: User description: "Spec 008 — Painel Administrativo (/admin) para gestão operacional de catálogo, estoque, pedidos e cupons com controle de acesso administrativo."

## Clarifications

### Session 2026-11-26

- Q: How should an unauthenticated visitor or non-admin user be handled when trying to access `/admin`? → A: Visitante não logado é redirecionado para `/login?redirect=/admin`; usuário logado sem perfil `ADMIN` vê tela de acesso negado (e APIs retornam `401`/`403`).
- Q: How should administrators create variants for a variable product in `/admin`? → A: Gerar automaticamente a matriz de combinações a partir dos atributos selecionados, permitindo editar SKU, preço, dimensões e estoque de cada linha (ou remover combinações indesejadas), além de suportar produto simples.
- Q: What should happen to the payment when an administrator cancels an order that is already `PAID` or `PROCESSING`? → A: Cancelar o pedido, devolver o estoque atomicamente e registrar/alertar que o estorno financeiro deve ser processado ou confirmado via Mercado Pago.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Controle de Acesso Administrativo & Visão Geral (Priority: P1)

Um operador autenticado com perfil de Administrador acessa o painel administrativo (`/admin`) para visualizar a saúde operacional da loja (pedidos aguardando pagamento, pedidos pagos prontos para separação, faturamento recente e alertas de variantes com estoque baixo), enquanto visitantes anônimos ou clientes comuns são impedidos de acessar qualquer tela ou operação administrativa.

**Why this priority**: Sem barreira de autorização (RBAC) aplicada em todas as rotas e ações administrativas, qualquer cliente poderia alterar preços, estoques ou status de pedidos.

**Independent Test**: Pode ser testado tentando acessar `/admin` e ações administrativas com: (a) visitante anônimo, (b) cliente comum (`CUSTOMER`) e (c) administrador (`ADMIN`), verificando bloqueio nos dois primeiros casos e exibição dos indicadores no terceiro.

**Acceptance Scenarios**:

1. **Given** um visitante não autenticado ou um cliente com perfil comum, **When** tenta acessar o painel `/admin` ou executar uma operação administrativa, **Then** o sistema bloqueia o acesso (negando execução na camada de servidor e redirecionando ou retornando erro de autorização).
2. **Given** um usuário autenticado com perfil Administrador, **When** acessa `/admin`, **Then** o painel exibe o resumo operacional com contagem de pedidos por status, faturamento total de pedidos pagos e lista de variantes com estoque baixo ou zerado.

---

### User Story 2 - Gestão de Catálogo & Ajustes de Estoque (Priority: P2)

Um Administrador gerencia o catálogo de produtos variáveis diretamente pelo painel: cria novos produtos com seus atributos e matriz de variantes (preço, SKU, dimensões para frete e estoque inicial), edita informações de produtos/variantes existentes (incluindo ativação/arquivamento) e realiza ajustes manuais de estoque com motivo registrado no histórico de movimentações.

**Why this priority**: A loja precisa permitir que a equipe opere o catálogo e reponha estoque sem depender de inserções diretas no banco de dados.

**Independent Test**: Pode ser testado criando um produto com duas variações pelo painel, editando o preço de uma variante, ajustando seu estoque (+10 unidades com motivo "Reposição de fornecedor") e confirmando na vitrine que o novo produto e o estoque atualizado aparecem corretamente.

**Acceptance Scenarios**:

1. **Given** um Administrador na seção de catálogo do `/admin`, **When** cria um novo produto com atributos e gera suas variantes informando SKU, preço, peso, dimensões e estoque inicial, **Then** o produto e suas variantes ficam disponíveis para consulta e venda (quando publicado como ativo).
2. **Given** uma variante existente no painel, **When** o Administrador altera o preço, peso/dimensões ou status do produto, **Then** as alterações passam a valer para novas compras sem alterar snapshots de pedidos antigos.
3. **Given** uma variante com estoque atual conhecido, **When** o Administrador registra um ajuste manual de estoque informando quantidade (positiva ou negativa) e motivo obrigatório, **Then** o saldo disponível é atualizado e uma movimentação de auditoria fica registrada no histórico.

---

### User Story 3 - Gestão de Pedidos & Atendimento Logístico (Priority: P3)

Um Administrador acompanha todos os pedidos da loja em `/admin/orders`, filtra por status ou busca por número/cliente/e-mail, abre o detalhe completo do pedido (itens com variante selecionada, endereço de entrega, histórico de pagamentos e envio) e avança o fluxo operacional: marca pedido pago como em preparação, informa código de rastreio ao marcar como enviado, confirma entrega ou cancela um pedido elegível.

**Why this priority**: Após o pagamento aprovado pelo gateway, a equipe precisa processar, despachar com código de rastreio e concluir ou cancelar pedidos.

**Independent Test**: Pode ser testado com um pedido existente no status `PAID`, avançando-o pelo painel para `PROCESSING`, depois para `SHIPPED` com código de rastreio, e verificando que o cliente enxerga o novo status e o código de rastreio na página do pedido.

**Acceptance Scenarios**:

1. **Given** um Administrador na listagem de pedidos, **When** filtra por status ou busca por número do pedido ou e-mail do cliente, **Then** o sistema exibe os pedidos correspondentes ordenados do mais recente para o mais antigo.
2. **Given** um pedido no status `PAID`, **When** o Administrador avança para `PROCESSING` e depois registra o envio (`SHIPPED`) informando o código de rastreio, **Then** o status do pedido é atualizado, o código de rastreio fica visível ao cliente e transições inválidas (ex.: pular de `PENDING_PAYMENT` direto para `DELIVERED`) são rejeitadas.
3. **Given** um pedido ainda elegível para cancelamento (`PENDING_PAYMENT`, `PAID` ou `PROCESSING`), **When** o Administrador cancela o pedido informando o motivo, **Then** o pedido passa para `CANCELLED` e o estoque reservado ou baixado dos itens é devolvido atomicamente.

---

### User Story 4 - Gestão de Cupons Promocionais (Priority: P4)

Um Administrador cria, visualiza, ativa/desativa e edita cupons de desconto em `/admin/coupons`, definindo código, tipo de desconto (percentual ou valor fixo), valor mínimo do pedido, período de validade e limite total de usos, além de acompanhar quantas vezes cada cupom já foi resgatado.

**Why this priority**: Permite campanhas promocionais recorrentes sem intervenção técnica no banco.

**Independent Test**: Pode ser testado criando um cupom de 15% de desconto no painel, aplicando-o no carrinho/checkout da loja e verificando no painel que o contador de usos foi incrementado após a compra.

**Acceptance Scenarios**:

1. **Given** um Administrador na seção de cupons, **When** cria um cupom com código único, tipo, valor do desconto, validade e limite de usos, **Then** o cupom passa a ser aceito na validação de checkout enquanto estiver ativo e dentro das regras.
2. **Given** um cupom ativo no painel, **When** o Administrador o desativa ou altera seu limite de usos, **Then** novas tentativas de uso respeitam imediatamente a configuração atualizada.

---

### Edge Cases

- O que acontece quando um usuário comum (`CUSTOMER`) tenta chamar diretamente um endpoint administrativo ou acessar `/admin`? O sistema retorna erro de acesso negado (`403`) nas APIs e bloqueia/redireciona na interface.
- O que acontece quando um Administrador tenta reduzir manualmente o estoque abaixo de zero ou abaixo da quantidade já reservada? O sistema rejeita o ajuste com mensagem clara preservando a integridade do saldo.
- O que acontece ao tentar avançar um pedido cancelado ou já entregue para outro status? A máquina de estados bloqueia a transição inválida e mantém o status atual.
- O que acontece ao tentar cadastrar um cupom com código já existente (mesmo em maiúsculas/minúsculas diferentes) ou SKU duplicado em variantes? O sistema valida unicidade e informa o conflito sem criar registro parcial.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST enforce server-side role verification (`ADMIN`) on every `/admin` page and every administrative API/action, redirecting unauthenticated page visits to `/login?redirect=/admin`, displaying an access-denied screen to authenticated `CUSTOMER` users, and rejecting unauthorized API requests with `401` or `403`.
- **FR-002**: System MUST provide an operational overview in `/admin` displaying order counts by status, total paid revenue, and a list of active variants at or below a low-stock threshold.
- **FR-003**: System MUST allow administrators to list, search, filter, create, edit, and archive/activate products, categories, attributes, and product variants; for variable products, the creation flow MUST automatically generate the attribute combination matrix with inline editing of SKU, price, weight, dimensions, and initial stock (plus removal of unwanted combinations), while also supporting simple single-variant products.
- **FR-004**: System MUST allow administrators to perform manual stock adjustments (addition or deduction) on any variant with a mandatory reason, recording an audit movement and rejecting adjustments that would result in negative available stock.
- **FR-005**: System MUST allow administrators to list and filter all store orders by status and search query (order number or customer email/name), and view full order details (items, selected variant snapshot, shipping address, payment transactions, and tracking code).
- **FR-006**: System MUST allow administrators to transition order statuses according to the valid order lifecycle (`PAID` → `PROCESSING` → `SHIPPED` → `DELIVERED`, or cancellation from eligible states), requiring a tracking code when marking an order as `SHIPPED`, restoring stock atomically upon cancellation, and flagging/recording when an already-paid order requires manual or webhook-confirmed financial refund in Mercado Pago.
- **FR-007**: System MUST allow administrators to list, create, update, and toggle active status of promotional coupons (percentage or fixed amount, minimum order value, validity window, and max usage limit), displaying current usage count.
- **FR-008**: System MUST keep all routes, API paths, query parameters, and code identifiers in English while displaying all administrative UI labels, tables, forms, and error messages in pt-BR.

### Key Entities *(include if feature involves data)*

- **Admin Dashboard Summary**: Visão agregada somente leitura com totais de pedidos por status, faturamento confirmado e alertas de estoque baixo.
- **Product & ProductVariant (Gestão Administrativa)**: Produtos variáveis e suas combinações de atributos com SKU único, preço, dimensões e estado de publicação.
- **StockMovement (Auditoria de Ajuste)**: Registro de entrada/saída manual de estoque com quantidade, tipo de movimentação e motivo informado pelo operador.
- **Order & Tracking**: Pedido com histórico de status, código de rastreio opcional/obrigatório no envio e vínculos com transações de pagamento.
- **Coupon**: Cupom promocional com código único normalizado, regra de desconto, validade, limite e contagem de uso.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das rotas e endpoints administrativos rejeitam requisições não autenticadas ou de usuários com perfil `CUSTOMER` nos testes automatizados.
- **SC-002**: Um Administrador consegue cadastrar um produto variável com matriz de variantes, ajustar estoque e publicar para venda em menos de 3 minutos sem acesso direto ao banco.
- **SC-003**: Atualizações de status de pedido (incluindo código de rastreio e cancelamento com estorno de estoque) refletem imediatamente na página do pedido do cliente e preservam 100% da integridade de estoque em testes automatizados.
- **SC-004**: Toda operação administrativa inválida (transição de status proibida, SKU/cupom duplicado, saldo de estoque negativo) retorna erro descritivo em pt-BR sem corromper registros existentes.

## Assumptions

- O primeiro usuário Administrador é provisionado via script de seed ou comando administrativo no banco de dados; não há tela pública de auto-cadastro de administradores.
- O painel `/admin` compartilha a mesma autenticação por sessão/cookie existente no módulo de clientes (Spec 004), diferenciando permissões pelo campo de perfil (`role = ADMIN`).
- O limiar padrão para alerta de "estoque baixo" no dashboard inicial é de 5 unidades ou menos (`<= 5`), podendo ser ajustado futuramente sem quebra de contrato.
- Edições de preço ou atributos de variantes no catálogo nunca alteram os snapshots de itens de pedidos já criados (Princípio II da Constitution).
