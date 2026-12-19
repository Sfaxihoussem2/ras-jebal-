# Prayer Times Service Design

## Intent

Deliver a complete, accurate prayer-times service for Ras Jebel in the existing Ras Jebel Digital application, inspired by Bizerte Connect. The service will show the current and Hijri dates, all five daily prayers, the next prayer, a live countdown, and personalized notification settings.

## Goals

- Add `/prieres` as a registered application route.
- Fetch AlAdhan prayer times for Ras Jebel using Tunisia calculation method 18 and `Africa/Tunis` timezone behavior.
- Refresh data once per day and cache the latest successful server response.
- Display no fabricated prayer times when the API is unavailable.
- Provide local notification support plus server-side Web Push for compatible browsers.
- Persist notification preferences and push subscriptions per browser subscription.
- Prevent duplicate notifications for the same prayer and alert offset.
- Keep the service responsive and consistent with the existing visual system.

## Non-goals

- Claiming official Saudi/Tunisian religious authority for AlAdhan calculations.
- Integrating Firebase unless required later.
- Sending notifications to devices that have not granted permission.
- Guaranteeing delivery on browsers or operating systems that block Web Push.

## Constraints

- Rash Jebel coordinates will remain explicit and auditable.
- The API response is only accepted when all required prayer fields are present.
- Errors will return an explicit unavailable state instead of invented timings.
- Browser subscriptions and preferences require HTTPS and user permission.
- Push delivery requires VAPID public/private keys and a server scheduler or process.

## Approach

Use the AlAdhan API for verified calculations, with method 18 and Ras Jebel coordinates. Cache the latest successful response in the backend and expose only sanitized timing data through tRPC.

Use standard Web Push plus VAPID rather than browser-only timers or Firebase. A service worker will receive closed-site notifications, and the Express backend will store push subscriptions and preferences in MySQL/Drizzle. A scheduler will calculate the daily target time for each enabled subscription and send at the exact configured offset.

Browser-only notifications will remain as a fallback while the page is open, preventing a silent false success if Web Push cannot be configured.

## UI

- Register a `Prieres` page at `/prieres`.
- Use the existing dark navy, blue, orange, and glass navigation system.
- Present a live clock and Gregorian/Hijri date block.
- Highlight the next prayer and show a dynamic countdown.
- Show Fajr, Dhuhr, Asr, Maghrib, and Isha in one five-card grid.
- Add sunrise only as contextual metadata; it is not one of the five configurable prayer alerts.
- Add a notification settings panel with global enable, per-prayer switches, 0/5/10/15-minute offset, sound toggle, and permission status.

## Notification Data Model

Store:

- Subscription endpoint and keys.
- Locale.
- Global enabled state.
- Fajr/Dhuhr/Asr/Maghrib/Isha enabled states.
- Shared pre-prayer offset.
- Sound preference.
- Daily sent notification identifiers for duplicate prevention.
- Created, updated, and last delivery timestamps.

## Scheduling

- Refresh the prayer times after midnight in `Africa/Tunis`.
- Recalculate target times from the latest API response.
- Schedule or rescan due notifications every minute.
- Send one payload per subscription/prayer/offset/date combination.
- Mark deliveries atomically or idempotently before network delivery attempts.
- Remove subscriptions rejected by the push provider as expired.

## Error Handling

- API timeout: return `liveFetched: false` and `timings: null`.
- Invalid API payload: return unavailable instead of partial or fabricated data.
- Push unsupported or denied: show the limitation explicitly.
- Missing VAPID configuration: disable server push and explain configuration is unavailable.
- Database unavailable: keep local preferences in browser storage and use page-open notifications when permitted.

## Validation

- Unit-test prayer parsing, Tunisia timezone date changes, next-prayer selection, and countdown rollover.
- Test API success and API failure states.
- Test each notification offset and duplicate prevention key.
- Verify `/prieres` renders all required states.
- Verify PWA registration and subscription creation in supported browsers.
