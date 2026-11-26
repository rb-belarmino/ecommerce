# API Contracts: Clientes, Autenticação & Endereços (Spec 004)

**Feature**: `004-customers-auth-addresses` | **Date**: 2026-11-26

Todos os endpoints validam entrada com **Zod** e retornam `{ data }` ou `{ error: { code, message, details? } }`.

## Auth (`/api/auth/*`)
- `POST /api/auth/register`: `{ name, email, password, phone?, marketingOptIn? }` → `201 Created` (seta cookie `auth_session` e mescla carrinho anônimo). `409 CONFLICT` se e-mail já existir.
- `POST /api/auth/login`: `{ email, password }` → `200 OK` (seta cookie `auth_session` e mescla carrinho anônimo). `401 UNAUTHORIZED` se inválido.
- `POST /api/auth/logout`: Limpa cookie `auth_session` → `200 OK`.
- `GET /api/auth/me`: Retorna `{ data: user | null }` da sessão atual.
- `POST /api/auth/password-reset/request`: `{ email }` → `200 OK` (sempre retorna sucesso genérico para não vazar e-mails).
- `POST /api/auth/password-reset/confirm`: `{ token, newPassword }` → `200 OK` ou `400 VALIDATION_ERROR` se expirado/usado.

## Conta & Endereços (`/api/account/*`, exige `auth_session` → `401` se não autenticado)
- `GET /api/account/profile` & `PATCH /api/account/profile`: `{ name, phone?, marketingOptIn? }`
- `GET /api/account/addresses` & `POST /api/account/addresses`
- `PATCH /api/account/addresses/[id]` & `DELETE /api/account/addresses/[id]`
