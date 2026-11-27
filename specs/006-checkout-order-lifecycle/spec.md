# Feature Specification: Checkout Híbrido & Ciclo de Pedido

**Feature Branch**: `006-checkout-order-lifecycle`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Spec 006: Fluxo de checkout híbrido (visitante ou autenticado), endereço, frete, cupom, criação do pedido com snapshot imutável dos itens/variantes, reserva de estoque, máquina de estados do pedido e convite pós-compra para criar conta."

## Clarifications

### Session 2026-11-26

- Q: Como o comprador visitante (*guest*) deve acessar com segurança a página `/orders/[orderNumber]` sem expor pedidos de terceiros? → A: Token aleatório (`guestAccessToken`) salvo em cookie HTTP-only no checkout e também aceito via `?token=...` para links externos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Finalizar Compra no Checkout Híbrido com Snapshot Imutável (Priority: P1)

Um comprador (visitante informando nome, e-mail, WhatsApp e endereço; ou cliente autenticado selecionando um endereço salvo) revisa seu carrinho em `/checkout`, escolhe uma modalidade de frete cotada para o CEP de destino, aplica opcionalmente um cupom válido e cria o pedido. O sistema reserva o estoque dos SKUs atomicamente, incrementa o uso do cupom, persiste um snapshot imutável dos itens/preços/atributos e converte o carrinho ativo.

**Why this priority**: Conecta todas as specs anteriores (Catálogo, Estoque, Carrinho, Clientes e Frete/Cupons) em uma transação de pedido íntegra e auditável.

**Independent Test**: Pode ser testada com um carrinho válido realizando checkout como visitante e como usuário logado, verificando criação do pedido com status `PENDING_PAYMENT`, snapshot preservado mesmo após alterar o preço no catálogo e reserva de estoque ativa.

**Acceptance Scenarios**:

1. **Given** um carrinho ativo com itens em estoque, endereço válido e modalidade de frete selecionada, **When** o comprador submete o checkout, **Then** o sistema cria o pedido em `PENDING_PAYMENT`, reserva o estoque (Spec 002), grava o snapshot imutável de cada variante (SKU, título, atributos, preço unitário) e marca o carrinho como convertido.
2. **Given** um cupom com `maxUses = 1` e `usedCount = 0`, **When** o checkout é concluído com esse cupom, **Then** o pedido registra o desconto exato e `usedCount` do cupom é incrementado atomicamente para `1`.
3. **Given** um pedido recém-criado cujo preço da variante no catálogo é alterado depois, **When** o pedido é consultado, **Then** os valores unitários e totais do pedido permanecem idênticos ao momento da compra.

---

### User Story 2 - Máquina de Estados do Pedido & Cancelamento com Estorno de Estoque (Priority: P2)

O pedido segue transições de estado estritamente validadas (`PENDING_PAYMENT` → `PAID` → `PREPARING` → `SHIPPED` → `DELIVERED`, ou `CANCELLED` / `REFUNDED`). Ao cancelar um pedido em `PENDING_PAYMENT`, a reserva de estoque é liberada; ao estornar um pedido já `PAID`, o estoque é devolvido ao saldo físico.

**Why this priority**: Prepara o ciclo completo para os webhooks de pagamento (Spec 007) e para a gestão de pedidos no painel administrativo (Spec 008).

**Independent Test**: Pode ser testada executando transições válidas e inválidas na máquina de estados e validando que cancelamento/estorno liberam/devolvem o estoque corretamente.

**Acceptance Scenarios**:

1. **Given** um pedido em `DELIVERED`, **When** tenta-se transicionar para `PENDING_PAYMENT` ou `CANCELLED`, **Then** a máquina de estados rejeita a transição inválida.
2. **Given** um pedido em `PENDING_PAYMENT` com reserva ativa, **When** o pedido é cancelado, **Then** o status muda para `CANCELLED` e a reserva de estoque é liberada.

---

### User Story 3 - Confirmação Pós-Compra, Convite para Criar Conta & Histórico (Priority: P3)

Após finalizar o pedido, o comprador é direcionado para `/orders/[orderNumber]` exibindo o resumo completo do pedido. Se comprou como visitante (*guest*), a página oferece um card de 1 clique para criar apenas uma senha (aproveitando nome, e-mail e WhatsApp já informados) e vincular o pedido à nova conta; clientes autenticados também visualizam seu histórico de pedidos em `/account`.

**Why this priority**: Entrega a melhor experiência de conversão do modelo híbrido sem gerar atrito antes da compra.

**Independent Test**: Pode ser testada concluindo um pedido como visitante, acessando `/orders/[orderNumber]`, criando a senha pelo card pós-compra e confirmando que o pedido passa a aparecer no histórico em `/account`.

**Acceptance Scenarios**:

1. **Given** um pedido criado como visitante (`userId = null`), **When** o visitante cria uma senha no card pós-compra de `/orders/[orderNumber]`, **Then** sua conta é criada, a sessão autenticada é iniciada e o pedido é vinculado ao seu `userId`.

---

### Edge Cases

- **Carrinho vazio ou com itens indisponíveis**: Tentativa de checkout deve ser bloqueada antes de criar pedido ou reservar estoque.
- **Falha de estoque durante o checkout**: Se outro comprador reservar a última unidade milissegundos antes, o checkout deve falhar com erro claro (`INSUFFICIENT_STOCK`) sem criar pedido nem incrementar `usedCount` do cupom.
- **Revalidação server-side de preços e frete**: Os valores de produtos, frete e desconto nunca devem ser confiados do cliente; o servidor recalcula tudo no momento do checkout.
- **Acesso à página `/orders/[orderNumber]`**: Visitante acessa com segurança via `guestAccessToken` gravado em cookie HTTP-only ao finalizar o checkout (e aceito opcionalmente via `?token=...`), enquanto cliente autenticado acessa seus próprios pedidos e `ADMIN` acessa qualquer pedido.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST suportar checkout híbrido em `/checkout` para visitantes (`guestName`, `guestEmail`, `guestPhone`) e clientes autenticados (`userId` + seleção de endereço salvo ou novo endereço).
- **FR-002**: O servidor MUST recalcular no momento da criação do pedido os preços vigentes das variantes, a cotação de frete selecionada (via `ShippingAggregator`) e o desconto do cupom (se informado).
- **FR-003**: A criação do pedido MUST executar em conjunto com reserva atômica de estoque (`ReserveStockUseCase`), incremento atômico de uso do cupom (validando `usedCount < maxUses`) e conversão do carrinho ativo para `CONVERTED`.
- **FR-004**: Cada `OrderItem` MUST gravar um snapshot imutável (`variantId`, `sku`, `productTitle`, `attributesSummary`, `unitPriceCents`, `quantity`, `lineTotalCents`), e o `Order` MUST gravar snapshot do endereço de entrega e do serviço de frete.
- **FR-005**: O sistema MUST implementar uma máquina de estados explícita para `OrderStatus` (`PENDING_PAYMENT`, `PAID`, `PREPARING`, `SHIPPED`, `DELIVERED`, `CANCELLED`, `REFUNDED`) bloqueando transições inválidas e integrando liberação/estorno de estoque no cancelamento/estorno.
- **FR-006**: A página `/orders/[orderNumber]` MUST exibir os detalhes do pedido e, para pedidos *guest* ainda sem conta associada, oferecer criação rápida de conta (apenas senha + opt-in) vinculando o pedido ao novo `userId`.
- **FR-007**: A área `/account` MUST listar os pedidos do cliente autenticado.

### Key Entities *(include if feature involves data)*

- **Order**: Pedido (`id`, `orderNumber` único legível ex.: `PED-2026-0001`, `userId` opcional, `guestAccessToken`, `guestName`, `guestEmail`, `guestPhone`, `status`, `subtotalCents`, `shippingCents`, `discountCents`, `totalCents`, `couponCode`, `shippingProvider`, `shippingService`, `shippingDeliveryDays`, `trackingCode`, snapshot de endereço, `createdAt`, `updatedAt`).
- **OrderItem**: Item imutável do pedido (`id`, `orderId`, `variantId`, `sku`, `productTitle`, `attributesSummary`, `unitPriceCents`, `quantity`, `lineTotalCents`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos pedidos criados possuem snapshot completo e imutável independente de alterações posteriores no catálogo ou endereços.
- **SC-002**: 100% das falhas de estoque ou cupom esgotado durante o checkout abortam a criação do pedido sem deixar reservas órfãs ou carrinhos convertidos indevidamente.
- **SC-003**: Visitantes conseguem finalizar uma compra e opcionalmente converter seu pedido em conta cadastrada em menos de 15 segundos após a compra.

## Assumptions

- **Pagamento na Spec 007**: Nesta Spec 006, o pedido nasce com status `PENDING_PAYMENT` e na página `/orders/[orderNumber]` exibimos o resumo e status aguardando pagamento; na Spec 007 conectaremos o botão/fluxo de pagamento do **Mercado Pago** (Pix/Cartão) e os webhooks que movem o pedido para `PAID`.
- **Regra de criação pós-compra**: Se o e-mail usado no pedido *guest* já pertencer a uma conta existente, o card pós-compra orienta o usuário a fazer login em vez de sobrescrever a conta existente.
