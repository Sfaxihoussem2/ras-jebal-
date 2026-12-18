# TASK 05 — Réservations de tables

## Implementation

- Added `reservations` with pending/confirmed/rejected/cancelled states, customer and moderator fields, unique references, and review timestamps.
- Added `reservation_actions` to record moderator approval, rejection, and cancellation actions.
- Added `notifications` for in-app customer updates.
- Added migration `drizzle/0007_reservations.sql`; it also adds the existing `moderator` user role while retaining `admin` access.

## API procedures

- `reservations.create`: authenticated customer submission; validates date, time, phone, guest count, business, duplicate pending requests, and always starts as `pending`.
- `reservations.mine`: returns only the authenticated customer's reservations.
- `reservations.cancel`: lets that customer cancel only their own pending reservation.
- `reservations.adminList` and `reservations.adminDetail`: protected by `moderatorProcedure` (moderator or admin).
- `reservations.moderate`: server-side approval, rejection with a required reason, or cancellation of a confirmed reservation; records moderator ID, review time, notes, and history.
- `reservations.notifications`: returns the authenticated customer's in-app notifications.

## UI

- Added the reservation form to `/commerces/:slug/site`.
- Added customer tracking at `/compte/reservations`.
- Added protected moderation at `/admin/reservations` with status and search filters and confirmation prompts.

## Notifications

Customer notifications are stored in the in-app `notifications` table for request received, confirmed, rejected, and cancelled events. No SMS, email, or WhatsApp provider is claimed or invoked.

## Verification

- `pnpm check` could not run in this environment because `pnpm` is not installed on PATH.
- The local TypeScript binary could not run because `node` is not installed on PATH.
- Database integration and browser tests remain to be run in an environment with Node.js, configured `DATABASE_URL`, and the existing authentication provider.
