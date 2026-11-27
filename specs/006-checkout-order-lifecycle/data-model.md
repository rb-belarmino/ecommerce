# Data Model: Checkout & Ciclo de Pedido (Spec 006)

## `OrderStatus`
`PENDING_PAYMENT | PAID | PREPARING | SHIPPED | DELIVERED | CANCELLED | REFUNDED`

## `Order`
- `id`: `String` (`@id @default(cuid())`)
- `orderNumber`: `String` (`@unique`, ex.: `PED-20261126-A1B2`)
- `userId`: `String?` (FK -> `User`, `onDelete: SetNull`)
- `guestAccessToken`: `String` (`@unique`)
- `guestName`: `String`
- `guestEmail`: `String`
- `guestPhone`: `String?`
- `status`: `OrderStatus` (default `PENDING_PAYMENT`)
- `subtotalCents`, `shippingCents`, `discountCents`, `totalCents`: `Int`
- `couponCode`: `String?`
- `shippingProvider`, `shippingService`: `String`
- `shippingDeliveryDays`: `Int`
- `trackingCode`: `String?`
- Snapshot de endereço: `shippingRecipientName`, `shippingPostalCode`, `shippingStreet`, `shippingNumber`, `shippingComplement?`, `shippingNeighborhood`, `shippingCity`, `shippingState`
- `items`: `OrderItem[]`
- `createdAt`, `updatedAt`: `DateTime`

## `OrderItem`
- `id`: `String` (`@id @default(cuid())`)
- `orderId`: `String` (FK -> `Order`, `onDelete: Cascade`)
- `variantId`: `String`
- `sku`, `productTitle`, `attributesSummary`: `String`
- `unitPriceCents`, `quantity`, `lineTotalCents`: `Int`
