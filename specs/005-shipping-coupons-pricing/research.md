# Research: Frete (Melhor Envio + Correios) & Cupons (Spec 005)

**Feature**: `005-shipping-coupons-pricing` | **Date**: 2026-11-26

## Decisões Técnicas

### 1. Agregador de Frete (`ShippingAggregator`) com Deduplicação e Tolerância a Falhas
- **Decision**: Implementar `ShippingAggregator` recebendo `ShippingProviderPort[]` (`MelhorEnvioAdapter`, `CorreiosAdapter`), executando `Promise.allSettled` com timeout por provedor (`4000ms`), normalizando o nome do serviço para chave de deduplicação (`PAC`, `SEDEX`, etc.) e mantendo a cotação de menor `priceCents` (desempatando por menor `deliveryDays`).
- **Rationale**: Atende integralmente à clarificação da Spec 005 e garante resiliência caso um dos provedores externos falhe ou fique lento.

### 2. Consolidação de Pacote a partir de Variantes (SKUs)
- **Decision**: `calculatePackageDimensions` soma `weightGrams * quantity` e calcula volume cúbico total (`sum(heightCm * widthCm * lengthCm * quantity)`) derivando dimensões equivalentes com pisos mínimos dos Correios (`16x11x2 cm`, `300g` mínimo).
- **Rationale**: Evita rejeições nas APIs reais dos Correios/Melhor Envio quando um item leve é cotado isoladamente.

### 3. Modo Sandbox Determinístico quando Sem Credenciais Externas
- **Decision**: Tanto `MelhorEnvioAdapter` quanto `CorreiosAdapter` verificam suas variáveis de ambiente (`MELHOR_ENVIO_TOKEN` e `CORREIOS_API_TOKEN`); quando ausentes em dev/testes, executam cálculo determinístico por região de CEP + peso (identificando o provedor real de origem) para que o fluxo completo funcione sem chaves pagas.
- **Rationale**: Permite testar ambos os adaptadores e a deduplicação ponta-a-ponta imediatamente.

### 4. Cupons em Centavos e Basis Points / Percentual
- **Decision**: `Coupon.type` (`PERCENTAGE` | `FIXED`). Para `PERCENTAGE`, `value` representa percentual inteiro (`1` a `100`, ex.: `10` = 10%), calculado com `Math.floor((subtotalCents * value) / 100)` e limitado a `subtotalCents`.
- **Rationale**: Cálculos 100% em inteiros sem arredondamento de ponto flutuante.
