# Feature Specification: Clientes, Autenticação & Endereços

**Feature Branch**: `004-customers-auth-addresses`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Spec 004: Cadastro, login, recuperação de senha, perfil do cliente, múltiplos endereços de entrega (CEP, validação) e controle de acesso (Cliente vs. Admin)."

## Clarifications

### Session 2026-11-26

- Q: O checkout futuro (Spec 006) exigirá login ou permitirá visitante (*guest*)? → A: Modelo Híbrido: visitante pode finalizar informando nome, e-mail, WhatsApp (`phone`) e endereço de entrega; clientes cadastrados têm carrinho sincronizado, múltiplos endereços salvos e opt-in de marketing (`marketingOptIn`).
- Q: Qual deve ser a política mínima de senha para cadastro e redefinição de senha dos clientes? → A: Mínimo de 8 caracteres (sem exigir maiúscula/símbolo obrigatório).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastro, Login e Mesclagem Automática de Carrinho (Priority: P1)

Um visitante cria sua conta informando nome, e-mail e senha (ou realiza login em uma conta existente). Ao autenticar-se com sucesso, o sistema inicia uma sessão segura e mescla automaticamente quaisquer itens que estavam no seu carrinho anônimo (Spec 003) para o carrinho da sua conta.

**Why this priority**: É a base de identidade do e-commerce, permitindo identificar o comprador no checkout, vincular pedidos e preservar o carrinho montado antes do login.

**Independent Test**: Pode ser testada cadastrando um novo usuário, adicionando um item como visitante, realizando login e confirmando que a sessão autenticada exibe o nome do cliente e preserva o item no carrinho.

**Acceptance Scenarios**:

1. **Given** um visitante com e-mail ainda não cadastrado e senha válida, **When** preenche o formulário de cadastro, **Then** a conta é criada com perfil `CUSTOMER`, a sessão autenticada é iniciada e eventuais itens do carrinho anônimo são mesclados para sua conta.
2. **Given** um usuário já cadastrado com credenciais válidas, **When** realiza login, **Then** a sessão é iniciada, o carrinho anônimo é mesclado e credenciais inválidas retornam mensagem genérica sem revelar se o e-mail existe.

---

### User Story 2 - Gerenciar Perfil e Múltiplos Endereços de Entrega (Priority: P2)

Um cliente autenticado acessa sua área de conta (`/conta`), atualiza seus dados básicos de perfil (nome e telefone) e cadastra, edita, define como padrão ou remove múltiplos endereços de entrega com validação de CEP brasileiro.

**Why this priority**: Endereços validados por CEP são pré-requisito direto para o cálculo de frete (Spec 005) e para o fluxo de checkout (Spec 006).

**Independent Test**: Pode ser testada autenticando um cliente, cadastrando dois endereços com CEP válido, marcando o segundo como endereço padrão e verificando que apenas um endereço permanece marcado como padrão.

**Acceptance Scenarios**:

1. **Given** um cliente autenticado sem endereços cadastrados, **When** cadastra seu primeiro endereço válido, **Then** ele é salvo automaticamente como endereço padrão (`isDefault = true`).
2. **Given** um cliente com dois endereços onde o primeiro é padrão, **When** define o segundo como padrão, **Then** o primeiro deixa de ser padrão e apenas o segundo fica marcado como padrão.

---

### User Story 3 - Controle de Acesso (RBAC) e Recuperação de Senha (Priority: P3)

O sistema distingue usuários com papel `CUSTOMER` e `ADMIN`, bloqueando no servidor qualquer acesso de não-administradores às áreas/operações administrativas, e permite que usuários solicitem e concluam a redefinição de senha por meio de token temporário de uso único.

**Why this priority**: Garante segurança das futuras rotas administrativas (`/admin`, Spec 008) e autonomia do cliente em caso de perda de senha.

**Independent Test**: Pode ser testada tentando acessar uma rota protegida de admin como `CUSTOMER` (recebendo `403 Forbidden`) e executando o fluxo completo de solicitação e confirmação de troca de senha com token temporário.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado com papel `CUSTOMER`, **When** tenta acessar um recurso exclusivo de `ADMIN`, **Then** o servidor bloqueia a requisição com erro de acesso negado (`403`).
2. **Given** um usuário que solicitou recuperação de senha e recebeu um token válido dentro do prazo, **When** envia a nova senha com o token, **Then** a senha é atualizada, o token é invalidado (uso único) e sessões antigas deixam de ser aceitas ou exigem novo login.

---

### Edge Cases

- **E-mail duplicado**: Tentativa de cadastro com e-mail já existente deve retornar conflito claro sem vazar dados da conta existente.
- **CEP inválido**: CEPs que não sigam o formato de 8 dígitos numéricos (ex.: `01001-000` ou `01001000`) devem ser rejeitados na validação.
- **Token de reset expirado ou já utilizado**: Deve ser rejeitado com erro claro sem alterar a senha.
- **Isolamento entre clientes**: Um cliente nunca pode visualizar, editar ou excluir endereços pertencentes a outro `customerId`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir cadastro de novos clientes com `name`, `email` único (normalizado em minúsculas), `password` (mínimo de 8 caracteres) armazenada exclusivamente via hash criptográfico seguro, `phone` (WhatsApp) opcional, `marketingOptIn` (booleano, padrão `false`) e `role` padrão `CUSTOMER`.
- **FR-002**: O sistema MUST autenticar usuários por e-mail e senha, emitindo sessão autenticada via cookie HTTP-only assinado e fornecendo endpoint/ação de logout.
- **FR-003**: No login ou cadastro, o sistema MUST invocar a mesclagem do carrinho anônimo (Spec 003) para o `customerId` autenticado sem bloquear a autenticação caso não haja carrinho anônimo.
- **FR-004**: O sistema MUST permitir ao cliente autenticado consultar e atualizar seu perfil (`name`, `phone`/WhatsApp, `marketingOptIn`) e gerenciar múltiplos endereços de entrega (`label`, `recipientName`, `postalCode`, `street`, `number`, `complement`, `neighborhood`, `city`, `state`, `isDefault`).
- **FR-005**: O sistema MUST validar CEP (8 dígitos), UF (2 letras) e garantir que no máximo um endereço por cliente esteja marcado como `isDefault = true`.
- **FR-006**: O sistema MUST garantir autorização no servidor (RBAC) diferenciando `CUSTOMER` e `ADMIN`, protegendo rotas privadas de conta (`401`) e rotas administrativas (`403`).
- **FR-007**: O sistema MUST suportar solicitação e conclusão de redefinição de senha via token criptográfico temporário com expiração e uso único.
- **FR-008**: A interface da loja MUST oferecer páginas de `/login`, `/cadastro`, `/recuperar-senha` e `/conta` (perfil + endereços), além de exibir o estado autenticado no cabeçalho.

### Key Entities *(include if feature involves data)*

- **User**: Conta de usuário (`id`, `name`, `email` único, `passwordHash`, `phone`/WhatsApp opcional, `marketingOptIn`, `role` `CUSTOMER | ADMIN`, `createdAt`, `updatedAt`).
- **Address**: Endereço de entrega do cliente (`id`, `userId`, `label`, `recipientName`, `postalCode`, `street`, `number`, `complement`, `neighborhood`, `city`, `state`, `isDefault`).
- **PasswordResetToken**: Token temporário de recuperação de senha (`id`, `userId`, `tokenHash` único, `expiresAt`, `usedAt` opcional).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Clientes conseguem se cadastrar, fazer login e cadastrar um endereço padrão em menos de 1 minuto.
- **SC-002**: 100% das senhas são armazenadas como hash seguro (nunca em texto plano) e 100% dos acessos não autorizados a rotas privadas/admin são bloqueados no servidor.
- **SC-003**: 100% dos logins preservam os itens do carrinho anônimo via mesclagem automática.

## Assumptions

- **Envio de e-mail de recuperação**: Nesta Spec 004, o envio de e-mail de recuperação de senha será abstraído atrás de uma porta `EmailSenderPort` com adaptador de console/log para desenvolvimento local (pronto para plugar Resend/SMTP depois).
- **Seed de Admin**: O `prisma/seed.ts` criará um usuário administrador inicial para facilitar testes de RBAC e da futura Spec 008 (`/admin`).
