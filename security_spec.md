# Security Specification & Hardening Audit

## 1. Data Invariants
1. **Wishlist Isolation**: A document under `/users/{userId}/wishlist/{productId}` may only be read, created, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`, with `userId` and `productId` matching the document payload.
2. **Order Ownership & PII Protection**: `/orders/{orderId}` contains customer PII (`customerEmail`, `shippingLine1`, `shippingPostal`). Reads (`get`, `list`) are strictly restricted to `resource.data.customerId == request.auth.uid` or `isAdmin()`.
3. **Order Integrity on Create**: An order may only be created with `customerId == request.auth.uid`, initial `status == 'Order Confirmed'`, `createdAt == request.time`, `updatedAt == request.time`, valid positive totals, and a valid server-issued hex `paymentReceiptHash`.
4. **Terminal State Locking**: Once an order reaches `status == 'Delivered'`, non-admin users cannot update it. Only admins can advance order fulfillment stages (`Order Confirmed` -> `Quality Inspection` -> `Dispatched from Hub` -> `In Transit` -> `Out for Delivery` -> `Delivered`).
5. **Line Item Relational Sync**: Every `/orders/{orderId}/items/{itemId}` read/write validates parent `/orders/{orderId}` ownership via `get()` (Master Gate).
6. **Admin Privilege Protection**: `/admins/{adminUid}` cannot be written from client SDKs; admin privileges require verified email matching the store owner or an existing admin record.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Wishlist Read**: Unauthenticated read on `/users/uid1/wishlist/vm-mens-parka-01`.
2. **Cross-User Wishlist Write**: Authenticated `uid2` creating `/users/uid1/wishlist/vm-mens-parka-01`.
3. **Shadow Field Injection on Wishlist**: Authenticated `uid1` creating wishlist item with extra field `isDiscounted: true`.
4. **Spoofed Wishlist Timestamp**: Authenticated `uid1` creating wishlist item with client-forged `addedAt` instead of `request.time`.
5. **Blanket Order List Query**: Authenticated `uid2` listing `/orders` without scoping to `customerId == uid2`.
6. **Cross-User Order Read**: Authenticated `uid2` reading `/orders/orderOwnedByUid1`.
7. **Order Status Shortcutting on Create**: Authenticated `uid1` creating `/orders/order1` with `status: 'Delivered'`.
8. **Client-Side Order Status Tampering**: Authenticated `uid1` (non-admin) updating their own order `status` to `'Delivered'`.
9. **Immutable Field Mutation**: Authenticated `uid1` or admin attempting to change `customerId` or `createdAt` or `totalCents` on an existing order.
10. **Email Spoofing Attack**: User with unverified email token (`email_verified: false`) matching admin email attempting to update an order status.
11. **Path Variable ID Poisoning**: Creating `/orders/invalid$id!withSpaces` or 1.5KB junk document ID.
12. **Self-Admin Escalation**: Authenticated `uid2` writing `/admins/uid2`.
