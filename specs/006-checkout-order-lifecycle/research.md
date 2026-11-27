# Research: Checkout Híbrido & Ciclo de Pedido (Spec 006)

**Feature**: `006-checkout-order-lifecycle` | **Date**: 2026-11-26

## Decisões Técnicas

### 1. Orquestração Segura do Checkout (Reserva + Pedido + Cupom + Carrinho)
- **Decision**: Executar `PlaceOrderUseCase` recalculando preços de catálogo, frete (`QuoteShippingUseCase`) e desconto (`ValidateCouponUseCase`) no servidor; reservar estoque via `OrderStockPort` usando `referenceId = orderNumber`; persistir `Order`, `OrderItem[]`, incrementar `Coupon.usedCount` atomicamente e converter `Cart.status = 'CONVERTED'` em `prisma.$transaction`. Se a persistência falhar após a reserva, executar compensação (`release(orderNumber)`).
- **Rationale**: Garante consistência entre módulos desacoplados sem deixar reservas órfãs ou cupons incrementados em caso de falha (Princípios I, II e V).

### 2. Máquina de Estados Pura (`order-state-machine.ts`)
- **Decision**: Definir mapa explícito `ALLOWED_ORDER_TRANSITIONS` e função pura `assertOrderTransition(from, to)` em `src/modules/orders/domain/order-state-machine.ts`, acionando `confirm` (ao ir para `PAID`), `release` (ao ir para `CANCELLED` de `PENDING_PAYMENT`) ou `refund` (ao ir para `REFUNDED` ou cancelar após pago).
- **Rationale**: Testabilidade unitária 100% determinística e reutilização direta na Spec 007 (Webhooks Mercado Pago) e Spec 008 (`/admin`).

### 3. Acesso Seguro do Visitante & Conversão Pós-Compra
- **Decision**: Gerar `guestAccessToken` aleatório de 24 bytes em todo pedido, gravar em cookie HTTP-only `guest_order_access` ao concluir o checkout e aceitar opcionalmente via `?token=...` na URL de `/orders/[orderNumber]`.
- **Rationale**: Protege dados pessoais contra enumeração de URLs e viabiliza o card pós-compra de 1 clique para criar conta.
