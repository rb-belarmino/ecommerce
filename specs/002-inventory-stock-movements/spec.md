# Feature Specification: Gestão de Estoque & Movimentações

**Feature Branch**: `002-inventory-stock-movements`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Spec 002: Gestão de Estoque por SKU/Variante, reserva temporária no checkout, baixa atômica na confirmação, estorno em cancelamentos e histórico de movimentações."

## Clarifications

### Session 2026-11-26

- Q: Como o sistema deve lidar com uma tentativa repetida de reserva usando o mesmo identificador de pedido/checkout (`referenceId`)? → A: Idempotente por `referenceId`: retorna a reserva ativa existente sem duplicar o bloqueio.
- Q: Como o sistema deve garantir que reservas temporárias expiradas sejam liberadas para que não continuem bloqueando o estoque disponível? → A: Híbrida: liberação automática sob demanda nos SKUs consultados/reservados + rotina de limpeza em lote.
- Q: Quando o saldo de estoque de um SKU muda, como a vitrine e a página do produto devem refletir essa mudança? → A: Invalidar o cache do catálogo ao cruzar disponibilidade (0 ↔ >0) e exibir aviso "Restam X unidades" na PDP quando em estoque baixo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultar Disponibilidade Real por SKU e Integrar ao Catálogo (Priority: P1)

Um comprador visualiza um produto na vitrine ou seleciona uma variante na página do produto e o sistema reflete a disponibilidade real daquele SKU considerando não apenas se a variante está ativa, mas também se há saldo disponível (quantidade física menos quantidade reservada).

**Why this priority**: Impede que o cliente selecione e tente comprar variações esgotadas, conectando diretamente o catálogo (Spec 001) ao controle real de estoque.

**Independent Test**: Pode ser testada cadastrando saldos diferentes para duas variantes do mesmo produto (ex.: SKU A com 5 unidades e SKU B com 0 unidades) e verificando que o catálogo marca apenas o SKU A como disponível e o SKU B como indisponível.

**Acceptance Scenarios**:

1. **Given** uma variante ativa com saldo físico de 5 unidades e 2 reservadas, **When** a disponibilidade do SKU é consultada, **Then** o sistema informa saldo disponível de 3 unidades e considera a variante disponível para compra.
2. **Given** uma variante ativa com saldo físico de 2 unidades e 2 reservadas (disponível = 0), **When** o comprador visualiza a página do produto, **Then** essa combinação é indicada como indisponível para seleção de compra.
3. **Given** um produto publicado onde todas as variantes ativas possuem saldo disponível igual a 0, **When** o produto é exibido na vitrine, **Then** o card exibe o selo "Indisponível".

---

### User Story 2 - Reservar, Confirmar Baixa e Estornar Estoque com Atomicidade (Priority: P2)

Durante o fluxo de compra, o sistema reserva temporariamente as unidades solicitadas de cada SKU no início do checkout, efetiva a baixa definitiva do saldo físico quando o pedido é confirmado/pago e libera ou estorna as unidades automaticamente caso a reserva expire ou o pedido seja cancelado.

**Why this priority**: Garante integridade financeira e operacional ao evitar *overselling* (vender a mesma última unidade para dois compradores simultâneos).

**Independent Test**: Pode ser testada simulando duas requisições simultâneas tentando reservar a última unidade disponível do mesmo SKU: exatamente uma reserva deve ser aprovada e a segunda deve ser rejeitada por insuficiência de saldo.

**Acceptance Scenarios**:

1. **Given** um SKU com 1 unidade disponível, **When** dois compradores tentam reservar 1 unidade simultaneamente, **Then** apenas uma reserva é criada com sucesso e a segunda falha informando estoque insuficiente.
2. **Given** uma reserva ativa de 2 unidades para um SKU com saldo físico 5 e reservado 2, **When** o pagamento é confirmado, **Then** o sistema converte a reserva em baixa definitiva (saldo físico passa para 3 e reservado para 0) registrando a movimentação de saída.
3. **Given** uma reserva ativa não confirmada cujo prazo expirou (ou um pedido cancelado antes do envio), **When** a liberação/estorno é executado, **Then** o saldo reservado retorna ao saldo disponível e uma movimentação de estorno/liberação é registrada.

---

### User Story 3 - Registrar Movimentações Auditáveis e Alertas de Estoque Baixo (Priority: P3)

Um operador de estoque realiza entradas de mercadoria, saídas manuais ou ajustes de inventário por SKU (com motivo obrigatório), configura um limite mínimo para alerta de estoque baixo e consulta o histórico cronológico completo de movimentações de cada variante.

**Why this priority**: Dá rastreabilidade completa sobre cada alteração de saldo para auditoria, reposição e conciliação de inventário.

**Independent Test**: Pode ser testada registrando uma entrada (+10), um ajuste (-2) e consultando o extrato do SKU para confirmar saldo final, motivos gravados e disparo da indicação de estoque baixo quando atingir o limite configurado.

**Acceptance Scenarios**:

1. **Given** um SKU com saldo físico 3 e limite mínimo configurado de 5, **When** o saldo disponível fica igual ou inferior a 5, **Then** o item passa a ser sinalizado com alerta de estoque baixo.
2. **Given** um operador registrando movimentação manual de ajuste negativo que resultaria em saldo físico inferior ao total atualmente reservado, **When** a operação é submetida, **Then** o sistema rejeita a alteração preservando as reservas ativas.

---

### Edge Cases

- **Quantidade inválida**: Tentativas de reservar, dar baixa ou movimentar quantidade menor ou igual a zero devem ser rejeitadas.
- **SKU sem registro de estoque inicializado**: Se uma variante existir no catálogo mas ainda não possuir registro de estoque inicializado, seu saldo disponível padrão deve ser tratado como zero (indisponível).
- **Idempotência de confirmação/liberação**: Confirmar ou liberar uma reserva que já foi confirmada ou liberada anteriormente não pode debitar ou creditar o saldo em duplicidade.
- **Lote multi-SKU no mesmo pedido**: Se um checkout contiver 3 SKUs diferentes e o terceiro não possuir saldo suficiente, nenhuma reserva parcial deve permanecer aplicada (operação tudo-ou-nada).
- **Expiração automática**: Reservas expiradas MUST ser liberadas de forma híbrida: automaticamente sob demanda antes de consultas/reservas nos SKUs afetados e via rotina/endpoint de limpeza em lote, evitando bloqueios indevidos de estoque.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST manter um registro de estoque individual por Variante (SKU) contendo saldo físico (`onHand`), saldo reservado (`reserved`) e limite mínimo opcional para alerta de estoque baixo (`lowStockThreshold`).
- **FR-002**: O saldo disponível de um SKU MUST ser calculado como `onHand - reserved`, nunca permitindo que `reserved` seja negativo ou superior a `onHand`.
- **FR-003**: O sistema MUST integrar a disponibilidade real de estoque ao catálogo (Spec 001), considerando uma variante disponível apenas quando estiver ativa e possuir saldo disponível maior que zero, e MUST invalidar o cache do catálogo sempre que um SKU cruzar a fronteira de disponibilidade (`0 ↔ >0`).
- **FR-004**: O sistema MUST suportar criação de reservas temporárias multi-SKU com prazo de expiração configurável, executando a validação e incremento de `reserved` de forma atômica (tudo-ou-nada) contra acessos concorrentes e garantindo idempotência por `referenceId` (retornando a reserva ativa existente se repetida).
- **FR-005**: O sistema MUST suportar a confirmação de reserva (decrementando `onHand` e `reserved` na mesma operação atômica) e a liberação/cancelamento de reserva (decrementando apenas `reserved`) de forma idempotente.
- **FR-006**: O sistema MUST suportar estorno de estoque para pedidos já confirmados e posteriormente cancelados, incrementando `onHand` e registrando movimentação auditável.
- **FR-007**: Toda alteração de saldo (`INBOUND`, `OUTBOUND`, `ADJUSTMENT`, `RESERVE`, `RELEASE`, `CONFIRM`, `REFUND`) MUST gerar um registro imutável no histórico de movimentações contendo SKU, tipo, quantidade, saldo resultante, referência opcional (ex.: ID do pedido/reserva) e motivo.
- **FR-008**: O sistema MUST impedir ajustes manuais negativos que deixem `onHand` menor que `reserved` ou menor que zero.
- **FR-009**: O sistema MUST sinalizar SKUs cujo saldo disponível esteja igual ou abaixo do `lowStockThreshold` configurado e exibir na página do produto o aviso "Restam X unidades" quando o SKU selecionado estiver nessa faixa.

### Key Entities *(include if feature involves data)*

- **StockItem**: Estado atual do estoque de uma Variante/SKU (`variantId` único, `onHand`, `reserved`, `lowStockThreshold`, data da última atualização).
- **StockReservation**: Reserva temporária vinculada a uma sessão de checkout ou pedido (`referenceId`, status `ACTIVE` / `CONFIRMED` / `RELEASED` / `EXPIRED`, `expiresAt`, itens reservados por `variantId` e `quantity`).
- **StockMovement**: Registro imutável de auditoria de movimentação (`variantId`, `type`, `quantityDelta`, `balanceAfter`, `reason`, `referenceId` opcional, `createdAt`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Sob 20 requisições concorrentes tentando reservar a última unidade de um SKU, 100% das execuções garantem exatamente 1 reserva aprovada e 0 ocorrências de saldo negativo ou *overselling*.
- **SC-002**: Em reservas multi-SKU onde ao menos 1 item falha por falta de saldo, 100% dos demais itens permanecem inalterados (atomicidade completa).
- **SC-003**: 100% das alterações de saldo possuem registro correspondente no histórico de movimentações com rastreabilidade de origem/motivo.
- **SC-004**: A consulta de disponibilidade por produto reflete atualizações de estoque respeitando a consistência do catálogo.

## Assumptions

- **Prazo padrão de reserva**: Reservas temporárias de checkout utilizam prazo padrão de 15 minutos (`900` segundos) quando nenhum prazo específico for informado.
- **Acesso ao Catálogo**: A integração com a Spec 001 ocorre exclusivamente por meio da porta `VariantAvailabilityPort` já definida no módulo de catálogo, sem acoplamento direto entre tabelas internas fora dos contratos.
- **Interface administrativa**: A gestão visual completa de estoque no `/admin` será entregue na Spec 008; nesta Spec 002 serão entregues o domínio transacional, adaptador de disponibilidade para o catálogo e endpoints REST validados para consulta, movimentação e reservas.
