# TASK 04 — Complete the Immobilier module

## Initial audit

- Branch: `desloppify-code-health`.
- Existing uncommitted changes were present before this task and were preserved.
- `/immobilier` previously rendered a client-only page backed by a hardcoded `seedListings` array and an in-memory admin form.
- The existing `listings` table already had owner identity and `pending/approved/rejected` moderation states, but lacked real-estate fields, photo metadata, and public listing procedures.
- Authentication is cookie/session based through `useAuth`, `protectedProcedure`, and `adminProcedure`.
- The existing image storage helper is `server/storage.ts`; its storage proxy is now registered by the server entrypoint so uploaded listing image URLs can be served.
- The supplied Miro board could not be loaded from this environment (401/loading state), so the existing Ras Jebel Digital design tokens, header/footer, responsive layout conventions, and the prior task report were used as the visual reference.
- The Bizerte Connect locations page was also inspected as the requested reference: its hero overlay, floating search card, trust row, listing cards, publish CTA, and safety notice were adapted to Ras Jebel Digital without copying its data.
- No Excel task tracker was found in the repository or workspace, so no spreadsheet was changed.

## Implemented features

### A. Homepage — Immobilier

- Data-backed Immobilier landing page with search form.
- Vente and Location entry points.
- Categories: Appartement, Maison, Villa, Terrain, Studio, Local commercial, Bureau.
- Recent listings section and publish CTA.
- Search and category links open the listing page with query parameters.

### B. Annonces immobilières

- New `/immobilier/annonces` route.
- Server-side title/location search, transaction, property type, city, price, surface, bedrooms, seller type, sorting, and pagination.
- Newest, lowest price, highest price, and largest surface sorting.
- Loading skeletons, empty state, unavailable/error state, and pagination controls.
- Listings are read from the database and only approved/sold/rented records are public.

### C. Ajouter un bien

- New `/immobilier/ajouter` route.
- Authenticated form for title, description, type, transaction, price, location, surface, land area, bedrooms, bathrooms, seller type, and contact information.
- Multiple image previews, main-image selection, removal, file type validation, and a 5 MB per-file limit.
- Images are uploaded through the existing storage service, then the listing is saved with the authenticated user as owner.
- New listings remain `pending` for moderation and are not publicly visible until approved.

### D. Fiche d'un bien

- New `/immobilier/:id` route.
- Gallery, main image, price, transaction, description, characteristics, location, publication date, seller information, telephone, WhatsApp, share, related properties, and report suspicious listing.
- Pending/rejected/missing records return an unavailable/not-published state.
- Sold and rented records remain viewable with their status represented by the listing data.

## Routes and components

- `/immobilier` — `client/src/pages/Immobilier.tsx`
- `/immobilier/annonces` — `client/src/pages/ImmobilierListings.tsx`
- `/immobilier/ajouter` — `client/src/pages/ImmobilierAdd.tsx`
- `/immobilier/:id` — `client/src/pages/ImmobilierDetail.tsx`
- Route registration — `client/src/App.tsx`

## Database and API changes

- Extended `listings` with transaction type, property type, currency, city, neighborhood, surface/land area, bedrooms, bathrooms, seller type, contact fields, image URLs, main image, coordinates, featured flag, published date, and sold/rented/expired/unavailable states.
- Added migration `drizzle/0006_immobilier.sql`.
- Added `immobilier.listings`, `immobilier.detail`, `immobilier.uploadImage`, `immobilier.create`, and `immobilier.report` tRPC procedures.
- Server-side input validation, public moderation filtering, authenticated creation, and report persistence are implemented.
- No online payments, shopping cart, or invented listings/contact data were added.

## Image storage

- Uses `storagePut` through `uploadPropertyImage` in `server/storage.ts`.
- `registerStorageProxy` is registered in `server/_core/index.ts` for `/manus-storage/*` image delivery.

## Authentication and moderation

- Property creation and uploads require the existing authenticated session.
- Owner ID is taken from the authenticated context; the client cannot choose it.
- New listings are always `pending` and excluded from public listing/detail queries until moderation approves them.
- Owner-scoped `immobilier.update` and `immobilier.delete` procedures are available; updates return a listing to `pending` moderation. A dedicated account-management UI remains outside the existing route set.

## Tests and results

- `npm run check` — attempted, but `npm`/Node.js is not installed or available on PATH in this execution environment.
- `npm test` — not run for the same environment limitation.
- `npm run build` — not run for the same environment limitation.
- VS Code Problems validation — unavailable because no language-service client was available.
- Miro comparison — attempted; board returned an unauthenticated loading/401 state.

## Remaining limitations

- Database migration and end-to-end browser journey require a Node/npm-enabled environment and configured `DATABASE_URL`/storage credentials.
- Existing moderation UI is outside the current route set; approval must use the project’s existing admin/database process.
- Coordinates/map rendering is supported in the schema but no map provider was added because the existing property data does not provide verified coordinates.
- Browser-level upload and moderation testing could not be completed without npm/Node and a running database/storage backend.
