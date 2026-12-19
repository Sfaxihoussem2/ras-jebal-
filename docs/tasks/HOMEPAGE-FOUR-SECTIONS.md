# Homepage — four sections

## Scope

This task covers only the homepage Bons plans, merchant CTA, newsletter, and footer sections. Existing unrelated worktree changes were preserved. No spreadsheet task tracker was present in the repository, so no tracker update was possible.

## Initial findings

| Section | Finding | Result |
| --- | --- | --- |
| Bons plans | `Home.tsx` rendered a hardcoded carousel and mapped cards to the first businesses returned by an unrelated query. | Replaced with an approved/date-valid offer query and real detail routes. |
| Merchant CTA | The CTA navigated to `/commerces`; `/pro/inscription` was only a placeholder page. | Added a validated pending-review registration form and mutation. |
| Newsletter | The mutation returned `{ subscribed: true }` without touching the database. | Added a unique subscription table, server validation, persistence, and duplicate handling. |
| Footer | Social icons pointed to `/` and the contact item pointed to an in-page hash. | Removed unconfigured social links and routed contact to `/contact`; existing internal links were checked against `App.tsx`. |

## Files created

- `client/src/pages/OfferDetail.tsx`
- `client/src/pages/MerchantRegistration.tsx`
- `drizzle/0004_homepage_sections.sql`
- `docs/tasks/HOMEPAGE-FOUR-SECTIONS.md`

## Files modified

- `client/src/pages/Home.tsx`
- `client/src/components/marketplace.tsx`
- `client/src/App.tsx`
- `server/routers.ts`
- `server/db.ts`
- `drizzle/schema.ts`
- `drizzle/meta/_journal.json`

## Database and API changes

- Added `offers` with title, description, image, category, merchant, prices, discount percentage, dates, status, and details URL.
- Added `merchant_registrations`; all public submissions default to `pending` for review.
- Added `newsletter_subscriptions` with a unique email constraint.
- Added `catalog.bonsPlans`, `catalog.offerBySlug`, and `catalog.registerMerchant` procedures.
- Updated `catalog.subscribeNewsletter` to persist normalized email addresses and return a duplicate result when the unique constraint is hit.
- Offers are publicly returned only when `status = approved` and the current date is within the offer dates. No real offers or prices were seeded.

## Implementation details

- Bons plans supports an all-categories option, live category filters, loading/error/empty states, a next-offer carousel interaction that stops at the final item, expired/unavailable exclusion, and `/offres/:slug` details.
- Merchant registration validates required fields on the client and server and reports success/error state. There is no new admin mutation; review status remains server-controlled.
- Newsletter uses browser email validation plus server-side Zod validation. It stores subscriptions only; no email provider or campaign delivery is configured, so the UI does not claim that emails were sent.
- Footer responsive layout and existing styling were retained. Unconfigured social channels are not displayed.

## Verification

- VS Code Problems checked the changed TypeScript files: no errors reported.
- `pnpm check`: not run because Node/pnpm is not available in the execution environment (`node` was not recognized).
- `pnpm test`: not run for the same environment limitation.
- `pnpm build`: not run for the same environment limitation.
- Browser testing was not performed.

## Acceptance status

The implementation is complete in source, but the four sections cannot be marked `Terminé` until the project checks and database migration are run in an environment with Node/pnpm and a configured database. The database currently has no production offer fixtures; this is intentional to avoid inventing merchant data.
