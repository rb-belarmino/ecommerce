# Feature Specification: Pagamentos (Mercado Pago) & Webhooks

**Feature Branch**: `007-payments-mercadopago-webhooks`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Spec 007: Gateway desacoplado atrás de PaymentGatewayPort com MercadoPagoAdapter (Pix/Cartão), registro de transações e endpoint de webhook idempotente com validação de assinatura atualizando pedido e estoque."

## Clarifications

### Session 2026-11-26

- Q: Se o cliente iniciar um pagamento para um pedido `PENDING_PAYMENT` e depois decidir tentar outro método, como proceder? → A: Permitir nova tentativa / troca de método enquanto o pedido estiver `PENDING_PAYMENT` (reaproveitando uma transação `PENDING` do mesmo método, se existir).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Iniciar Pagamento Desacoplado para Pedido Pendente (Priority: P1)

Na página do pedido (`/orders/[orderNumber]`), enquanto o status estiver `PENDING_PAYMENT`, o comprador escolhe o método de pagamento (Pix ou Checkout/Cartão via Mercado Pago), o sistema aciona a porta `PaymentGatewayPort`, persiste a transação de pagamento vinculada ao pedido e exibe o código Pix Copia e Cola / link de pagamento.

**Why this priority**: Permite concluir financeiramente os pedidos criados na Spec 006 mantendo o domínio 100% isolado do SDK/API do Mercado Pago.

**Independent Test**: Pode ser testada iniciando um pagamento Pix para um pedido `PENDING_PAYMENT`, confirmando criação da transação (`PENDING`) e exibição do payload Pix na tela do pedido.

**Acceptance Scenarios**:

1. **Given** um pedido em status `PENDING_PAYMENT`, **When** o comprador solicita pagamento via `PIX` ou `CHECKOUT_PRO`, **Then** o sistema cria uma `PaymentTransaction` vinculada ao pedido usando `PaymentGatewayPort` e retorna as instruções de pagamento (`pixCopyPaste` ou `checkoutUrl`).
2. **Given** um pedido que já possui status diferente de `PENDING_PAYMENT` (ex.: `PAID` ou `CANCELLED`), **When** tenta-se iniciar um novo pagamento, **Then** o sistema bloqueia a operação com erro de conflito.

---

### User Story 2 - Processar Webhooks Idempotentes com Validação de Assinatura (Priority: P2)

Quando o Mercado Pago envia uma notificação de evento de pagamento ao endpoint de webhook, o sistema valida a assinatura criptográfica da requisição, verifica idempotência pelo identificador único do evento, atualiza o status da `PaymentTransaction` e aciona a transição correspondente do pedido (Spec 006): `APPROVED` → `PAID` (confirmando baixa do estoque), `REJECTED`/`CANCELLED` → `CANCELLED` (liberando reserva), `REFUNDED` → `REFUNDED` (estornando estoque).

**Why this priority**: Garante que confirmações, cancelamentos e estornos ocorram de forma segura, sem fraudes por webhooks forjados e sem duplicidade de efeitos em retentativas.

**Independent Test**: Pode ser testada enviando um webhook assinado válido para aprovar um pedido, reenviando o mesmo evento pela segunda vez (verificando idempotência sem segunda transição) e enviando um webhook com assinatura inválida (recebendo rejeição `401`).

**Acceptance Scenarios**:

1. **Given** um pedido em `PENDING_PAYMENT` com transação vinculada, **When** um webhook válido com evento `payment.approved` é recebido, **Then** o pedido transiciona para `PAID` e a reserva de estoque é confirmada.
2. **Given** um evento de webhook já processado anteriormente (`eventId` repetido), **When** o mesmo webhook chega novamente em retentativa, **Then** o sistema reconhece a duplicidade, retorna `200 OK` sem reprocessar efeitos colaterais.
3. **Given** uma requisição de webhook com assinatura inválida ou ausente (quando segredo configurado), **When** atinge o endpoint, **Then** o sistema rejeita com `401 Unauthorized`.

---

### User Story 3 - Auditoria e Histórico de Transações por Pedido (Priority: P3)

Cada tentativa de pagamento e cada evento de webhook recebido ficam registrados para rastreabilidade financeira e auditoria, permitindo consultar a transação atual na página do pedido.

**Why this priority**: Facilita suporte ao cliente e conciliação de pagamentos sem depender exclusivamente do painel externo do gateway.

**Independent Test**: Pode ser testada consultando o pedido após iniciar pagamento e receber webhook, verificando que o status da transação e o `externalPaymentId` estão persistidos.

**Acceptance Scenarios**:

1. **Given** um pedido com pagamento iniciado e aprovado via webhook, **When** os detalhes do pedido são consultados, **Then** o status da transação reflete `APPROVED` e o `externalPaymentId` está registrado.

---

### Edge Cases

- **Assinatura inválida**: Rejeitar com `401` sem alterar transação, pedido ou estoque.
- **Evento para pedido já finalizado**: Se o pedido já estiver `PAID` e chegar outro evento `approved` com novo `eventId`, tratar graciosamente sem quebrar a máquina de estados.
- **Modo sandbox sem credenciais**: Quando `MERCADOPAGO_ACCESS_TOKEN` não estiver definido em desenvolvimento local, o `MercadoPagoAdapter` opera em modo sandbox determinístico (gerando Pix/URL simulada e permitindo testar aprovação via webhook local).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST definir a porta `PaymentGatewayPort` isolando o domínio de pagamentos dos detalhes de SDK/HTTP do provedor, implementada por `MercadoPagoAdapter` (e adaptador em memória para testes).
- **FR-002**: O sistema MUST suportar criação de intenção/transação de pagamento (`PIX` e `CHECKOUT_PRO`) apenas para pedidos em `PENDING_PAYMENT`, garantindo acesso autorizado (dono autenticado ou `guestAccessToken`) e permitindo troca de método (reaproveitando transação `PENDING` do mesmo método quando existente).
- **FR-003**: O sistema MUST persistir `PaymentTransaction` (`orderId`, `provider`, `method`, `externalPaymentId`, `status`, `amountCents`, `pixCopyPaste`, `pixQrCodeBase64`, `checkoutUrl`, `rawPayload`).
- **FR-004**: O sistema MUST persistir `WebhookEvent` (`provider`, `externalEventId` único, `eventType`, `processedAt`) garantindo processamento idempotente de eventos repetidos.
- **FR-005**: O endpoint de webhook MUST validar a assinatura criptográfica do provedor antes de processar qualquer evento.
- **FR-006**: Eventos normalizados (`payment.approved`, `payment.cancelled`, `payment.refunded`) MUST acionar `TransitionOrderStatusUseCase` (Spec 006) para atualizar o pedido e o estoque atomicamente.
- **FR-007**: A página `/orders/[orderNumber]` MUST exibir os controles para pagar (Pix / Checkout Mercado Pago) quando `PENDING_PAYMENT`, além de exibir QR/código Pix Copia e Cola e botão de simulação em ambiente de desenvolvimento quando sem credencial real.

### Key Entities *(include if feature involves data)*

- **PaymentTransaction**: Registro de pagamento vinculado a um pedido (`id`, `orderId`, `provider`, `method` `PIX | CHECKOUT_PRO`, `externalPaymentId`, `status` `PENDING | APPROVED | REJECTED | CANCELLED | REFUNDED`, `amountCents`, `pixCopyPaste`, `pixQrCodeBase64`, `checkoutUrl`, `createdAt`, `updatedAt`).
- **WebhookEvent**: Registro de idempotência de webhooks (`id`, `provider`, `externalEventId` único composto, `eventType`, `processedAt`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos webhooks duplicados são ignorados de forma idempotente sem duplicar transições de pedido ou confirmações de estoque.
- **SC-002**: 100% dos webhooks com assinatura inválida são bloqueados com `401`.
- **SC-003**: É possível adicionar outro gateway de pagamento implementando apenas `PaymentGatewayPort` sem alterar regras de pedido ou estoque.

## Assumptions

- **Webhook Secret**: Configurado via `MERCADOPAGO_WEBHOOK_SECRET` no `.env` (com validação HMAC-SHA256 no `MercadoPagoAdapter`).
- **Checkout Pro / Pix**: Quando `MERCADOPAGO_ACCESS_TOKEN` está presente, o adapter chama as APIs reais `/v1/payments` (Pix) e `/checkout/preferences` (Checkout Pro) do Mercado Pago; sem token, opera em modo sandbox local.
