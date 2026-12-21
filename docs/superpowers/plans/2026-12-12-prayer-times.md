# Prayer Times Service Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete Ras Jebel prayer-times page with live AlAdhan data, countdowns, PWA support, and configurable Web Push notifications.

**Architecture:** Keep prayer calculations and push scheduling in the Express/tRPC backend, and keep UI state and browser subscription management in a dedicated React page plus service worker. Persist subscriptions/preferences in Drizzle/MySQL and use standard VAPID Web Push.

**Tech Stack:** React 19, Wouter, tRPC, Express, Drizzle/MySQL, AlAdhan API, Service Worker, Web Push, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-prayer-times-design.md`

## Global Constraints

- Use Ras Jebel coordinates `37.215`, `10.12`, country Tunisia, timezone `Africa/Tunis`, and AlAdhan method `18`.
- Display only five configurable prayers: Fajr, Dhuhr, Asr, Maghrib, Isha.
- Never invent or display fallback prayer times when AlAdhan is unavailable.
- Support exact-time plus 5/10/15-minute notification offsets and per-prayer disablement.
- Support server-side Web Push for closed browsers and browser-only notifications while a page is open.
- Avoid duplicate pushes using a composite date/prayer/offset/subscription key.
- Preserve existing colors and glass navigation, and add no unrelated route or UI changes.

## Review Focus

- Midnight rollover at `Africa/Tunis`: next-prayer calculation must move to the next day's Fajr and countdown must not become negative. Owned by Task 2.
- API unavailable or partial response: the UI and API must return an explicit unavailable state, never fabricated times. Owned by Task 1.
- Notification permission denied or unsupported: settings must explain the limitation and must not claim push delivery. Owned by Tasks 3 and 4.
- Web Push expiry or invalid VAPID configuration: expired subscriptions must be removed and missing keys must disable server delivery safely. Owned by Task 5.
- Duplicate scheduler ticks: one date/prayer/offset/subscription key must produce at most one send attempt. Owned by Task 5.

---

### Task 1: Add accurate prayer API parsing and route registration

**Files:**
- Modify: `server/externalData.ts`
- Modify: `server/routers.ts`
- Modify: `client/src/App.tsx`
- Modify: `client/src/pages/Prieres.tsx`
- Test: `server/prayerTimes.test.ts`

**Interfaces:**
- Consumes: AlAdhan endpoint `https://api.aladhan.com/v1/timings/DD-MM-YYYY`
- Produces: `getRasJebelPrayerTimes()` with `timings: PrayerTimings | null`, `liveFetched`, `fallbackReason`, `dateReadable`, `hijriDate`, `methodName`, `updatedAt`, and `mosques`
- Produces: `/prieres` route rendered by `Prieres`

- [ ] **Step 1: Write failing tests for live success, unavailable API, partial payload, and Tunisia date handling**

Create `server/prayerTimes.test.ts` covering:

```ts
expect(data.liveFetched).toBe(true);
expect(data.timings).toMatchObject({
  Fajr: "05:38",
  Dhuhr: "12:12",
  Asr: "14:49",
  Maghrib: "17:10",
  Isha: "18:40",
});
```

Assert unavailable API and partial payload return `timings: null`, `liveFetched: false`, and a non-empty fallback reason.

- [ ] **Step 2: Run `npm test -- server/prayerTimes.test.ts` and verify it fails**

Expected: missing implementation or missing test exports.

- [ ] **Step 3: Replace the fixed prayer cache/fallback behavior**

In `server/externalData.ts`:

- Use `DD-MM-YYYY` in Africa/Tunis with a date function, not UTC `toISOString().slice(0, 10)`.
- Call AlAdhan with latitude `37.215`, longitude `10.12`, method `18`, and `timezonestring=Europe/Tunis` or `Africa/Tunis` if accepted by the selected endpoint.
- Accept only responses containing `Fajr`, `Dhuhr`, `Asr`, `Maghrib`, and `Isha`.
- Cache successful results until local midnight plus a short safety margin.
- Return `timings: null` when the API fails, and never return static prayer times.

- [ ] **Step 4: Register `Prieres` in `client/src/App.tsx` at `/prieres`**

- [ ] **Step 5: Re-run `npm test -- server/prayerTimes.test.ts` and verify pass**

Expected: all prayer API parsing and unavailable-state tests pass.

### Task 2: Complete the prayer page live clock and countdown

**Files:**
- Modify: `client/src/pages/Prieres.tsx`
- Test: `client/src/pages/Prieres.test.tsx`

**Interfaces:**
- Consumes: `trpc.catalog.prayerTimes.useQuery()`
- Produces: `getNextPrayer(now, timings)` pure export
- Produces: `formatCountdown(milliseconds)` pure export

- [ ] **Step 1: Write failing tests for next-prayer selection and countdown formatting**

Add tests asserting Fajr is next after midnight, Isha followed by next-day Fajr, exact prayer time enters the next prayer state, and countdown rolls over safely.

- [ ] **Step 2: Run `npm test -- client/src/pages/Prieres.test.tsx` and verify it fails**

- [ ] **Step 3: Implement live clock, Gregorian/Hijri dates, next-prayer highlight, and countdown**

In `Prieres.tsx`:

- Update every second.
- Render an unavailable panel instead of cards or countdown when `timings` is null.
- Exclude Sunrise from the five configurable prayer cards.
- Keep the existing three-language copy and header/footer patterns.
- Add an open notification-settings panel action.

- [ ] **Step 4: Re-run the page tests and `npm run build:static`**

Expected: tests pass and frontend build succeeds.

### Task 3: Add PWA manifest and service worker

**Files:**
- Create: `public/manifest.webmanifest`
- Create: `public/sw.js`
- Modify: `client/index.html`
- Modify: `client/src/main.tsx`
- Test: `server/prayerPush.test.ts`

**Interfaces:**
- Produces: `navigator.serviceWorker.ready`
- Produces: `PushSubscription` JSON sent to tRPC
- Handles: `push`, `notificationclick`, and `notificationclose`

- [ ] **Step 1: Add a failing manifest/service-worker registration test**

Test that the app registers `/sw.js` only in secure contexts and that the manifest is linked in `client/index.html`.

- [ ] **Step 2: Implement manifest and service worker**

Create a web app manifest for Ras Jebel Digital and a service worker that:

- Shows the prayer title and a Ras Jebel-specific body.
- Uses an available app icon.
- Opens or focuses `/prieres` on notification click.
- Handles sound preference as a payload flag where browser policy permits it.

- [ ] **Step 3: Register the service worker from `client/src/main.tsx`**

Use an error-safe registration with no success-shaped fallback.

- [ ] **Step 4: Run tests and verify build**

### Task 4: Add subscription and preference persistence

**Files:**
- Create: `drizzle/` migration for prayer subscriptions/preferences
- Modify: `drizzle/schema.ts`
- Modify: `server/db.ts`
- Modify: `server/routers.ts`
- Modify: `client/src/pages/Prieres.tsx`
- Test: `server/prayerPreferences.test.ts`

**Interfaces:**
- Mutation: `catalog.savePrayerPreferences(input)`
- Mutation: `catalog.removePrayerSubscription(input)`
- Query: `catalog.prayerPushPublicKey()`
- Input preferences: `enabled`, `prayers[]`, `offsetMinutes`, `soundEnabled`, `locale`

- [ ] **Step 1: Write failing tests for preference validation and subscription removal**

Assert invalid offsets are rejected, unknown prayer keys are rejected, and removing a subscription deletes only that endpoint.

- [ ] **Step 2: Add Drizzle tables**

Define one subscription table and no duplicate notification table:

- Use composite unique key `dateKey/prayer/offset/subscriptionId`.
- Store endpoint, p256dh, auth, preferences, locale, and timestamps.

- [ ] **Step 3: Implement tRPC mutations and public VAPID key query**

Add server-only VAPID private key handling through environment variables.

- [ ] **Step 4: Build settings UI**

Add global enable switch, five per-prayer switches, segmented 0/5/10/15 offset control, sound switch, permission status, and enable/disable action.

- [ ] **Step 5: Run tests and build**

### Task 5: Implement server push scheduling and duplicate prevention

**Files:**
- Create: `server/prayerPush.ts`
- Modify: `server/_core/index.ts`
- Create: `server/prayerPush.test.ts`
- Package: add `web-push`

**Interfaces:**
- Produces: `schedulePrayerPushes()`
- Produces: `sendDuePrayerPushes(now, prayerData, subscriptions)`
- Produces: `prayerNotificationKey(dateKey, prayer, offsetMinutes, subscriptionId)`

- [ ] **Step 1: Write failing tests for exact time, offsets, duplicate keys, and expired endpoint removal**

At least cover:

- Exact Maghrib send at its local time.
- Isha 15 minutes before send.
- Same key sent twice produces one delivery attempt.
- HTTP 410 endpoint removes the subscription.

- [ ] **Step 2: Add Web Push configuration and scheduler**

- Read `VAPID_SUBJECT`, `VAPID_PUBLIC_KEY`, and `VAPID_PRIVATE_KEY`.
- Fetch prayer times once per local-day scheduler cycle.
- Rescan due pushes every minute.
- Create one payload per enabled prayer and offset.
- Store the sent key before attempting delivery.

- [ ] **Step 3: Integrate scheduler startup into `server/_core/index.ts`**

Do not start scheduler jobs when VAPID keys are missing; expose this as a clear server log and keep the UI push unavailable.

- [ ] **Step 4: Run tests and build**

### Task 6: Final integration and accessibility verification

**Files:**
- Modify: `client/src/pages/Prieres.tsx`
- Modify: `client/src/index.css`
- Modify: `client/src/components/marketplace.tsx`

- [ ] **Step 1: Verify `/prieres` can be reached from all navigation surfaces**

Confirm desktop, mobile, and footer links route to `/prieres`.

- [ ] **Step 2: Verify responsive and accessible states**

Check 320px mobile width, desktop width, loading, unavailable API, permission denied, sound disabled, and push unavailable states.

- [ ] **Step 3: Run `npm test`, `npm run check`, and `npm run build:static`**

Expected: test suite passes, type check passes, and production build succeeds.

- [ ] **Step 4: Review the final branch diff**

Check no static prayer fallback remains, no unrelated files changed, and no notification secrets are included in client code or git.
