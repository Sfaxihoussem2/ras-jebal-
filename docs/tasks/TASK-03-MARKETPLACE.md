# TASK 03 — Marketplace implementation report

## Initial audit

- Branch: `desloppify-code-health`.
- Existing marketplace routes were `/marketplace` and `/produits/:slug`.
- Existing products are catalogue records with text prices and text availability. They did not have numeric inventory, carts, checkout, orders, or order authorization procedures.
- Existing authentication is cookie/session based and exposes `protectedProcedure` and `adminProcedure` through tRPC.
- Existing visual components and styles in `client/src/components/marketplace.tsx` were reused.
- The supplied Miro board could not be opened from the execution environment, so the existing marketplace components and local screenshots were used as the design reference.
- No Excel task tracker was found in the repository.

## Existing functionality

- Dynamic catalogue listing and product detail queries already existed through `catalog.products` and `catalog.productBySlug`.
- Existing listing search, category filtering, pagination, product comparison, source links, loading/empty states, and responsive styling were preserved.
- Existing authentication and role middleware were reused.

## Implemented functionality

### Product listing

- Added server-side minimum and maximum price filters.
- Added price ascending, price descending, and newest sorting.
- Preserved search, category filtering, pagination, dynamic data loading, product links, and error/empty states.
- Product cards now show a safe stock state and only enable add-to-cart when numeric stock is verified.

### Product details

- Added quantity controls with minimum quantity and stock ceiling validation.
- Added add-to-cart integration with success/error feedback.
- Added explicit stock status and preserved existing product, merchant, source, and comparison information.
- Existing-not-found and unavailable data states remain intact.

### Shopping cart

- Added `CartProvider` with localStorage persistence for guest carts.
- Added `/panier` with item display, quantity controls, remove, clear, subtotal, and checkout form.
- Added cart badge/navigation link in the shared marketplace header.
- Added authenticated cart tables and procedures for server persistence/synchronization.
- Checkout synchronizes the guest cart to the authenticated cart, then creates the order server-side.

### Orders

- Added `/commandes` order history and `/commandes/:reference` order details.
- Added cash-on-delivery order creation only; no online payment success is simulated.
- Server validates product identity, verified price, stock, quantity, and totals before creating an order.
- Product name, slug, image, unit price, quantity, and line total are snapshotted in order items.
- Stock decrement and cart clearing occur inside the order transaction.
- Customers can only query their own orders; order status updates require the existing admin role.

## Routes created or corrected

- `/marketplace` — enhanced listing filters and sorting.
- `/produits/:slug` — quantity-aware cart action.
- `/panier` — new cart and checkout route.
- `/commandes` — new authenticated order history route.
- `/commandes/:reference` — new authenticated order detail route.

## Files created or modified

### Created

- `client/src/lib/cart.tsx`
- `client/src/pages/Cart.tsx`
- `client/src/pages/Orders.tsx`
- `drizzle/0005_marketplace.sql`
- `docs/tasks/TASK-03-MARKETPLACE.md`

### Modified

- `drizzle/schema.ts`
- `drizzle/meta/_journal.json`
- `server/db.ts`
- `server/routers.ts`
- `client/src/App.tsx`
- `client/src/components/marketplace.tsx`
- `client/src/pages/Marketplace.tsx`
- `client/src/pages/ProductDetail.tsx`

## Database and API changes

- Added nullable `products.stock`; existing catalogue rows remain unverified rather than receiving invented stock.
- Added `carts`, `cart_items`, `orders`, and `order_items` tables.
- Added `commerce.cart`, `commerce.syncCart`, `commerce.updateCartItem`, `commerce.removeCartItem`, `commerce.clearCart`, `commerce.createOrder`, `commerce.orders`, `commerce.orderByReference`, and admin-only `commerce.updateOrderStatus` procedures.
- Added migration `0005_marketplace.sql`; no destructive migration was used.

## Security and authorization

- Cart and order mutations require an authenticated user.
- Order reads are filtered by the authenticated user ID.
- Status changes use `adminProcedure`.
- Price, stock, quantity, and total are verified on the server; frontend totals are never trusted.
- Orders reject products without numeric price and verified numeric stock.

## Validation performed

- Editor TypeScript diagnostics: no errors in all changed TypeScript/TSX files.
- `npm run check`: attempted, but `npm` is not installed/on PATH in the execution environment.
- `npm test` and `npm run build`: not executed because the required npm executable is unavailable.
- Browser journey testing: not completed because the development server could not be started without npm.

## Remaining limitations

- Existing seeded catalogue products do not contain verified numeric prices or stock, so they intentionally cannot be purchased yet. Merchants/admin need an inventory-management path or data import before live checkout can succeed.
- Guest carts persist locally, but creating an order requires login because the existing application has no guest-order identity model.
- Only cash on delivery is exposed because no configured online payment provider was found.
- Merchant-facing incoming-order management was not added because no existing merchant order interface or merchant-product ownership schema was present.
