<!--
Sync Impact Report:
- Version change: 1.0.0 -> 1.1.0 (MINOR: Added English routes/code & pt-BR UI convention)
- Modified principles: Added language convention under Stack Tecnológica & Restrições
- Added sections: None
- Removed sections: None
- Follow-up TODOs: None
-->

# E-commerce Variável Constitution

## Core Principles

### I. Arquitetura Modular & Ports and Adapters (NON-NEGOTIABLE)

Toda regra de negócio e caso de uso (`src/modules/<domain>/domain` e `application`) MUST ser isolada de detalhes tecnológicos e provedores externos. Módulos de domínio MUST NOT importar diretamente SDKs de pagamento (Mercado Pago), transportadoras (Melhor Envio, Correios) ou primitivas HTTP do Next.js. Toda integração externa MUST ser definida atrás de interfaces TypeScript (`ports/`) e implementada em `infrastructure/adapters/`, permitindo trocar ou adicionar provedores sem alterar o núcleo de negócio.

### II. Integridade Transacional & Snapshot Imutável

Operações críticas de estoque (reserva, baixa e estorno) e criação de pedidos MUST ser executadas dentro de transações atômicas no PostgreSQL (`prisma.$transaction`), prevenindo *overselling* em requisições concorrentes. Todo item de pedido MUST armazenar um snapshot imutável dos dados da variante no momento da compra (SKU, atributos selecionados, título, preço unitário e dimensões), garantindo que edições ou exclusões futuras no catálogo nunca alterem pedidos históricos.

### III. Testes & Qualidade por Spec (NON-NEGOTIABLE)

Nenhuma spec é considerada concluída sem cobertura de testes automatizados validando suas regras de negócio e contratos críticos. Regras de domínio (cálculo de variações, cupons, frete, máquina de estados do pedido) MUST possuir testes unitários rápidos usando adaptadores em memória/mock. Rotas de API críticas, transações de estoque e webhooks MUST possuir testes de integração verificáveis.

### IV. Segurança, Validação de Fronteira & Idempotência

Toda entrada externa (Route Handlers, Server Actions, formulários e query params) MUST ser validada com schemas estritos (Zod) antes de atingir a camada de aplicação. O painel administrativo (`/admin` e endpoints administrativos) MUST aplicar verificação de autorização (RBAC) no servidor em todas as operações. Webhooks de pagamento (Mercado Pago) MUST validar assinatura/autenticidade e implementar processamento idempotente para evitar duplicidade de confirmações ou baixas de estoque.

### V. Desenvolvimento Incremental Spec-a-Spec

O sistema MUST ser construído de forma incremental, uma spec por vez, respeitando a ordem de dependências e o ciclo completo do Spec-Kit (`Specify` -> `Clarify` -> `Plan` -> `Checklist` -> `Tasks` -> `Implement`). Módulos MUST se comunicar apenas por meio de contratos e casos de uso públicos, evitando acoplamento direto entre internals de domínios distintos.

## Stack Tecnológica & Restrições

- **Framework Fullstack**: Next.js (App Router) com TypeScript (`strict: true`) atendendo Storefront e Painel Admin (`/admin`) na mesma aplicação.
- **Banco de Dados & ORM**: PostgreSQL hospedado no Neon, gerenciado exclusivamente via Prisma ORM e migrations versionadas.
- **Pagamentos**: Mercado Pago via `PaymentGatewayPort` (`MercadoPagoAdapter` + `MockPaymentAdapter` para testes).
- **Frete**: Melhor Envio e Correios via `ShippingProviderPort` + `ShippingAggregator` (`MelhorEnvioAdapter`, `CorreiosAdapter`, `MockShippingAdapter`), com fallback gracioso caso um provedor falhe temporariamente.
- **Convenção de Idioma (Código/Rotas vs. UI)**: Todas as rotas de página (ex.: `/products/[slug]`, `/categories/[slug]`, `/cart`, `/account`, `/login`, `/register`, `/forgot-password`, `/checkout`, `/admin`), endpoints de API, query params, nomes de componentes, arquivos e identificadores de código MUST ser escritos em **inglês**. Apenas textos visíveis e mensagens de erro exibidas na interface do usuário permanecem em **pt-BR**.
- **Observabilidade & Erros**: Logs estruturados nas camadas de infraestrutura e erros de domínio tipados, sem vazamento de stack traces ou segredos para o cliente.

## Fluxo de Desenvolvimento & Quality Gates

- Cada nova funcionalidade inicia com `/speckit-specify` gerando `specs/NNN-nome/spec.md` (foco em *o quê* e *por quê*, agnóstico de tecnologia).
- Ambiguidades críticas MUST ser resolvidas via `/speckit-clarify` antes do desenho técnico.
- O plano técnico (`/speckit-plan`) MUST verificar explicitamente a conformidade com os Princípios I a V desta Constitution antes da geração de tarefas (`/speckit-tasks`).
- Nenhum código de aplicação é considerado pronto sem passar por `tsc --noEmit`, linter e suíte de testes da spec atual.

## Governance

Esta Constitution prevalece sobre quaisquer práticas ad-hoc ou decisões locais de implementação. Emendas exigem atualização explícita deste documento com incremento de versão semântica:
- **MAJOR**: Remoção ou redefinição incompatível de princípios ou stack central.
- **MINOR**: Adição de novo princípio, módulo transversal ou restrição obrigatória.
- **PATCH**: Clarificações textuais ou ajustes sem impacto normativo.

Toda revisão de plano (`/speckit-plan`) e revisão de código MUST verificar aderência a esta Constitution. Desvios temporários só são permitidos se documentados e justificados no `plan.md` da respectiva spec.

**Version**: 1.1.0 | **Ratified**: 2026-11-26 | **Last Amended**: 2026-11-26
