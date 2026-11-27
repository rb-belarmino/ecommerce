# API Contracts: Checkout & Pedidos (Spec 006)

- `POST /api/checkout`: `{ contact: { name, email, phone? }, addressId?, address?, shipping: { provider, serviceCode }, couponCode? }` → `201 Created` (`{ data: order }`, seta cookie `guest_order_access`).
- `GET /api/orders`: Lista pedidos do cliente autenticado (`401` se não autenticado).
- `GET /api/orders/[orderNumber]?token=...`: Retorna pedido validando `userId === session.userId` ou `role === 'ADMIN'` ou `guestAccessToken`.
- `POST /api/orders/[orderNumber]/transition`: `{ toStatus, trackingCode? }` (`ADMIN` apenas).
- `POST /api/orders/[orderNumber]/claim-account`: `{ password, marketingOptIn? }` → `201 Created` (cria conta para pedido *guest*, vincula `userId` e seta cookie `auth_session`).
