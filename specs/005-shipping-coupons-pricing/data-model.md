# Data Model: Frete & Cupons (Spec 005)

## `Coupon`
- `id`: `String` (`@id @default(cuid())`)
- `code`: `String` (`@unique`, normalizado em uppercase)
- `type`: `Enum CouponType (PERCENTAGE, FIXED)`
- `value`: `Int` (`> 0`; `1..100` se `PERCENTAGE`, centavos se `FIXED`)
- `minOrderCents`: `Int?` (`>= 0`, avaliado sobre `subtotalCents` dos produtos)
- `maxUses`: `Int?` (`> 0`)
- `usedCount`: `Int` (default `0`)
- `startsAt`: `DateTime?`
- `expiresAt`: `DateTime?`
- `isActive`: `Boolean` (default `true`)
- `createdAt`, `updatedAt`: `DateTime`
