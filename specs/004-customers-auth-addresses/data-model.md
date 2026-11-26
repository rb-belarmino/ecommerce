# Data Model: Clientes, Autenticação & Endereços (Spec 004)

**Feature**: `004-customers-auth-addresses` | **Date**: 2026-11-26

## Entidades e Regras

### 1. `User`
- `id`: `String` (`@id @default(cuid())`)
- `name`: `String` (min 2 chars)
- `email`: `String` (`@unique`, normalizado em lowercase)
- `passwordHash`: `String`
- `phone`: `String?` (WhatsApp / telefone)
- `marketingOptIn`: `Boolean` (default `false`)
- `role`: `Enum UserRole (CUSTOMER, ADMIN)` (default `CUSTOMER`)
- `addresses`: `Address[]`
- `resetTokens`: `PasswordResetToken[]`
- `createdAt`, `updatedAt`: `DateTime`

### 2. `Address`
- `id`: `String` (`@id @default(cuid())`)
- `userId`: `String` (FK -> `User`, `onDelete: Cascade`)
- `label`: `String` (ex.: "Casa", "Trabalho")
- `recipientName`: `String`
- `postalCode`: `String` (8 dígitos numéricos normalizados)
- `street`: `String`
- `number`: `String`
- `complement`: `String?`
- `neighborhood`: `String`
- `city`: `String`
- `state`: `String` (UF 2 letras maiúsculas)
- `isDefault`: `Boolean` (default `false`)
- `createdAt`, `updatedAt`: `DateTime`
- Índice: `@@index([userId, isDefault])`

### 3. `PasswordResetToken`
- `id`: `String` (`@id @default(cuid())`)
- `userId`: `String` (FK -> `User`, `onDelete: Cascade`)
- `tokenHash`: `String` (`@unique`)
- `expiresAt`: `DateTime`
- `usedAt`: `DateTime?`
- `createdAt`: `DateTime` (`@default(now())`)
