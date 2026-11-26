# Feature Specification: Frete (Melhor Envio + Correios) & Cupons

**Feature Branch**: `005-shipping-coupons-pricing`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Spec 005: Cálculo de frete por CEP usando peso/dimensões das variantes com Melhor Envio e Correios desacoplados atrás de porta/agregador, e cupons de desconto (% ou fixo, validade, limite de uso, valor mínimo)."

## Clarifications

### Session 2026-11-26

- Q: Como o agregador de frete deve exibir os resultados quando Melhor Envio e Correios retornarem serviços equivalentes (ex.: PAC e SEDEX)? → A: Deduplicar serviços idênticos exibindo apenas o de menor preço ao cliente.
- Q: O valor mínimo (`minOrderCents`) e o cálculo do desconto do cupom devem incidir apenas sobre o subtotal dos produtos ou também sobre o frete? → A: Apenas sobre o subtotal dos produtos (`subtotalCents`), sem incidir sobre o frete.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cotar Frete Simultaneamente (Melhor Envio e Correios) (Priority: P1)

Um comprador informa seu CEP de destino no carrinho (ou antes do checkout) e visualiza as opções de envio disponíveis (ex.: PAC, SEDEX, Jadlog/transportadoras via Melhor Envio e serviços diretos dos Correios) com nome do serviço, provedor de origem, preço em reais e prazo estimado em dias úteis, calculados com base no peso e nas dimensões das variantes (SKUs) selecionadas.

**Why this priority**: O cálculo transparente de frete antes do checkout reduz abandono de carrinho e atende diretamente à arquitetura modular exigida para múltiplos provedores de envio.

**Independent Test**: Pode ser testada informando um CEP válido e uma lista de itens (SKUs com peso e dimensões) e verificando que o agregador retorna cotações normalizadas de ambos os provedores (ou mantém os resultados do provedor ativo caso o outro falhe temporariamente).

**Acceptance Scenarios**:

1. **Given** um carrinho com variantes possuindo peso e dimensões cadastrados e um CEP de destino válido, **When** a cotação de frete é solicitada, **Then** o sistema consulta Melhor Envio e Correios em paralelo e retorna uma lista ordenada por preço com serviço, provedor, valor e prazo.
2. **Given** que um dos provedores (ex.: Melhor Envio) está temporariamente indisponível ou sem credencial configurada, **When** a cotação é solicitada, **Then** o sistema ignora graciosamente a falha parcial e retorna normalmente as cotações do outro provedor (Correios), registrando o aviso no log.

---

### User Story 2 - Validar e Aplicar Cupons de Desconto (Priority: P2)

Um comprador digita um código de cupom promocional (percentual ou valor fixo) no carrinho; o sistema valida existência, status ativo, janela de validade, valor mínimo do pedido e limite máximo de utilizações, calculando o desconto exato sobre o subtotal dos produtos sem permitir total negativo.

**Why this priority**: Permite campanhas promocionais e descontos comerciais com regras auditáveis antes da criação do pedido (Spec 006).

**Independent Test**: Pode ser testada validando um cupom percentual (ex.: `BEMVINDO10`), um cupom fixo (ex.: `DESCONTO20`), um cupom expirado e um cupom com valor mínimo não atingido, verificando os valores calculados e mensagens de erro claras.

**Acceptance Scenarios**:

1. **Given** um cupom ativo `BEMVINDO10` (10% de desconto, valor mínimo R$ 50,00) e um carrinho com subtotal R$ 100,00, **When** o cupom é aplicado, **Then** o desconto calculado é de R$ 10,00 e o total com desconto dos produtos passa para R$ 90,00.
2. **Given** um cupom expirado, inativo, esgotado (atingiu `maxUses`) ou cujo `minOrderCents` não foi atingido, **When** o comprador tenta aplicá-lo, **Then** o sistema rejeita com mensagem clara explicando o motivo sem aplicar desconto.

---

### User Story 3 - Simulador de Frete & Cupom Integrado ao Carrinho (Priority: P3)

Na página `/cart`, o comprador informa o CEP para simular e selecionar uma opção de frete e aplica/remove um cupom de desconto, visualizando o resumo financeiro completo atualizado (Subtotal + Frete - Desconto = Total Estimado).

**Why this priority**: Fecha a experiência pré-checkout na vitrine preparando os dados exatos que seguirão para a Spec 006 (Checkout & Pedidos).

**Independent Test**: Pode ser testada acessando `/cart` com um item adicionado, simulando o CEP, selecionando uma opção de frete, aplicando um cupom válido e confirmando o recálculo do Total Estimado.

**Acceptance Scenarios**:

1. **Given** um carrinho com itens válidos em `/cart`, **When** o comprador informa o CEP, escolhe um frete de R$ 18,90 e aplica um cupom de R$ 10,00 sobre subtotal de R$ 79,90, **Then** o resumo exibe Subtotal R$ 79,90, Frete R$ 18,90, Desconto -R$ 10,00 e Total R$ 88,80.

---

### Edge Cases

- **CEP inválido**: CEPs fora do formato de 8 dígitos devem ser rejeitados imediatamente com erro de validação antes de consultar provedores externos.
- **Todos os provedores falham**: Se nenhum provedor retornar cotações (ex.: ambos fora do ar), retornar erro claro ao usuário orientando tentar novamente em instantes.
- **Desconto maior que o subtotal**: Em cupons de valor fixo superiores ao subtotal (ex.: cupom de R$ 100,00 em subtotal de R$ 60,00), o desconto deve ser limitado ao subtotal dos produtos (nunca gerando valor negativo).
- **Código de cupom case-insensitive**: O código digitado (`bemvindo10` vs `BEMVINDO10`) deve ser normalizado em maiúsculas sem espaços extras.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST definir uma porta desacoplada para provedores de frete (`ShippingProviderPort`) e um agregador (`ShippingAggregator`) capaz de consultar **Melhor Envio** e **Correios** em paralelo, normalizando todas as cotações em um formato único (`provider`, `serviceCode`, `serviceName`, `priceCents`, `deliveryDays`) e deduplicando serviços equivalentes pelo menor preço.
- **FR-002**: O agregador de frete MUST tolerar falhas parciais: se um provedor falhar ou estiver sem credenciais, MUST retornar as cotações dos provedores saudáveis sem quebrar a requisição.
- **FR-003**: O cálculo de frete MUST consolidar peso total (soma de `weightGrams * quantity`) e dimensões equivalentes dos pacotes a partir dos dados das variantes (SKUs) do catálogo (Spec 001).
- **FR-004**: O sistema MUST suportar cupons de desconto do tipo `PERCENTAGE` (percentual inteiro ou decimal em basis points) e `FIXED` (valor fixo em centavos) com regras configuráveis de `minOrderCents`, `maxUses`, `usedCount`, `startsAt`, `expiresAt` e `isActive`.
- **FR-005**: O desconto e a validação de valor mínimo (`minOrderCents`) do cupom MUST incidir exclusivamente sobre o subtotal dos produtos (`subtotalCents`, sem incluir o frete) e ser limitados a `subtotalCents` (`discountCents <= subtotalCents`).
- **FR-006**: O sistema MUST expor endpoints validados para cotação de frete por CEP + itens (ou carrinho atual) e para validação/aplicação de cupom.
- **FR-007**: A página `/cart` MUST integrar o simulador de frete por CEP (com seleção da opção desejada) e o campo de aplicação/remoção de cupom exibindo o Total Estimado.

### Key Entities *(include if feature involves data)*

- **ShippingQuote**: Resultado normalizado de cotação (`provider`: `MELHOR_ENVIO | CORREIOS | MOCK`, `serviceCode`, `serviceName`, `priceCents`, `deliveryDays`).
- **Coupon**: Cupom promocional persistido (`id`, `code` único em maiúsculas, `type` `PERCENTAGE | FIXED`, `value` — percentual ou centavos, `minOrderCents`, `maxUses`, `usedCount`, `startsAt`, `expiresAt`, `isActive`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Cotações de frete retornam opções normalizadas em menos de 3 segundos mesmo quando um dos provedores externos falha ou sofre timeout.
- **SC-002**: 100% dos cálculos de desconto respeitam teto do subtotal, validade temporal, valor mínimo e limite de uso sem valores negativos ou arredondamentos incorretos.
- **SC-003**: É possível adicionar ou substituir um provedor de frete implementando apenas `ShippingProviderPort` sem alterar regras de negócio ou UI.

## Assumptions

- **Credenciais externas em desenvolvimento**: Em ambiente local sem tokens reais de Melhor Envio (`MELHOR_ENVIO_TOKEN`) ou Correios (`CORREIOS_USER`/`CORREIOS_PASSWORD`), os respectivos adaptadores podem operar em modo fallback/sandbox calculado por tabela determinística de CEP/peso (ou desabilitados graciosamente) e usar APIs reais quando as variáveis de ambiente estiverem configuradas.
- **CEP de origem padrão**: Será configurado via variável de ambiente `SHIPPING_ORIGIN_CEP` (padrão `01001000` em desenvolvimento).
- **Incremento de `usedCount` do cupom**: A contabilização definitiva de uso (`usedCount++`) ocorrerá atomicamente na criação do pedido (Spec 006); na Spec 005 validamos `usedCount < maxUses`.
