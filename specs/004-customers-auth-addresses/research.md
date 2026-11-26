# Research: Clientes, Autenticação & Endereços (Spec 004)

**Feature**: `004-customers-auth-addresses` | **Date**: 2026-11-26

## Decisões Técnicas

### 1. Hash de Senhas com `node:crypto` (`scrypt`) atrás de `PasswordHasherPort`
- **Decision**: Implementar `ScryptPasswordHasherAdapter` usando `crypto.scrypt` (salt aleatório de 16 bytes + `crypto.timingSafeEqual`), encapsulado atrás de `PasswordHasherPort`.
- **Rationale**: Nativo do Node.js 20+, resistente a ataques de força bruta sem dependências nativas C++ que quebram builds serverless.

### 2. Sessão Stateless Assinada via Cookie HTTP-Only (`auth_session`)
- **Decision**: Emitir cookie HTTP-only `auth_session` assinado com HMAC-SHA256 (`AUTH_SECRET`) contendo `{ userId, role, exp }`.
- **Rationale**: Permite verificação instantânea de autenticação e RBAC no servidor (`requireAuth`, `requireAdmin`) sem round-trip extra ao Neon em cada requisição, mantendo proteção contra XSS (`httpOnly`) e CSRF (`SameSite=Lax`).

### 3. Mesclagem Automática de Carrinho no Login/Cadastro
- **Decision**: Definir `CartMergerPort` em `customers/ports/` e implementar `CartModuleMergerAdapter` invocando `MergeCartsUseCase` (Spec 003) quando `guestSessionToken` existir no cookie `cart_session`. Atualizar os endpoints `/api/cart/*` para resolver `{ customerId }` automaticamente quando `auth_session` estiver presente.
- **Rationale**: Mantém desacoplamento entre módulos (Princípio V) e garante continuidade imediata do carrinho autenticado.

### 4. Recuperação de Senha com Token Hash e `EmailSenderPort`
- **Decision**: Gerar token aleatório de 32 bytes, persistir apenas seu hash SHA-256 em `PasswordResetToken` com expiração de 1 hora e `usedAt`, e enviar via `EmailSenderPort` (`ConsoleEmailSenderAdapter` em desenvolvimento).
- **Rationale**: Evita exposição do token caso o banco seja lido e prepara troca transparente para Resend/SMTP em produção.
