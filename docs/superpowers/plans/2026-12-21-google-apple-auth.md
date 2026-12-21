# Google and Apple Sign-In Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Google and Apple registration/sign-in while preserving email/password accounts, and add an optional Tunisian/international phone contact to profiles.

**Architecture:** Use server-side Google and Apple OIDC flows, mapping provider subjects to local users and issuing the existing `AUTH_SECRET` session cookie. Store phone numbers on the existing user record; keep phone contact optional and separate from authentication.

**Tech Stack:** React, TypeScript, Express, tRPC, Drizzle/MySQL, Vitest, `jose`, and a maintained OIDC client (`openid-client`).

**Spec:** `docs/superpowers/specs/2026-12-21-google-apple-auth-design.md`

## Global Constraints

- Keep the existing email/password registration, login, and session cookie.
- Do not silently link accounts by matching email.
- Phone is optional profile contact information only; do not add phone login, SMS/call verification, MFA, or phone recovery.
- Accept local 8-digit Tunisian numbers and international numbers, and normalize to E.164 (using `+216` for local Tunisian numbers).
- Keep provider credentials in server environment variables; never commit credentials.
- Provider round trips require externally configured Google and Apple credentials.

## Review Focus

- **Invalid OAuth state or nonce:** reject the callback and do not create a session.
- **Invalid issuer, audience, signature, or nonce in the provider response:** reject the callback.
- **A provider identity already linked to another user:** reject linking and preserve both accounts.
- **An unlinked provider with an email matching an existing account:** do not auto-merge; return a clear sign-in/link instruction.
- **Apple's first response without an email:** create and later recognize the user by provider subject without requiring email.
- **Invalid phone or empty phone:** reject malformed input; normalize valid local/international input and store empty input as `NULL`.

## File map

- `drizzle/schema.ts`, the next migration after `0015_minisite_reviews.sql`, and `drizzle/meta/_journal.json`: nullable user phone and provider identity mapping.
- `server/phone.ts`: phone input normalization and validation shared by registration and account updates.
- `server/_core/oauthProviders.ts`: provider start/callback routes, state/nonce/PKCE, identity resolution, and account linking.
- `server/_core/emailAuth.ts`: share the existing session-signing and cookie helpers with provider callbacks.
- `server/_core/index.ts`, `.env.example`, and `README.md`: register provider routes and document required configuration/callback URLs.
- `server/routers.ts`: authenticated phone update mutation.
- `client/src/pages/Login.tsx`: Google/Apple actions and optional phone on email registration.
- `client/src/pages/Account.tsx`: edit/save phone and authenticated Google/Apple linking actions.
- `server/phone.test.ts`, `server/oauthProviders.test.ts`, and `server/authProfile.test.ts`: focused unit and route/data behavior tests.

---

### Task 1: Add phone and provider identity storage

**Files:**
- Modify: `drizzle/schema.ts`
- Create: next sequential Drizzle migration after `0015_minisite_reviews.sql`
- Modify: `drizzle/meta/_journal.json`
- Create: `server/phone.ts`
- Test: `server/phone.test.ts`

**Interfaces:**
- Produces: `normalizePhone(value: string): string | null`, returning an E.164 number or `null` for empty input; rejects invalid phone input.
- Produces: `oauthIdentities` Drizzle table, with provider `google | apple`, provider subject, user ID, creation time, and a unique `(provider, subject)` key.
- Produces: nullable `users.phone`.

- [ ] **Step 1: Write phone-normalization tests**

  In `server/phone.test.ts`, cover trimming, empty input returning `null`, an 8-digit Tunisian number normalizing to `+216` plus digits, explicit `+216`, another international `+` number, and malformed input throwing a validation error.

- [ ] **Step 2: Run the focused test and confirm it fails**

  Run: `pnpm exec vitest run server/phone.test.ts`
  Expected: FAIL because `normalizePhone` is not implemented.

- [ ] **Step 3: Implement phone normalization**

  Implement `normalizePhone` in `server/phone.ts`. Accept local Tunisian 8-digit input and international numbers; normalize to E.164; reject malformed values instead of silently storing them.

- [ ] **Step 4: Add schema and migration**

  Add `users.phone` as nullable `varchar(32)`. Add `oauth_identities` with a provider enum, `subject varchar(255)`, `userId`, `createdAt`, and a unique provider/subject index. Create the next sequential SQL migration and journal entry; do not apply it to a production database.

- [ ] **Step 5: Run focused test and type check**

  Run: `pnpm exec vitest run server/phone.test.ts`
  Expected: PASS.
  Run: `pnpm run check`
  Expected: PASS with the schema changes.

### Task 2: Implement secure Google and Apple OAuth

**Files:**
- Modify: `package.json` and `pnpm-lock.yaml`
- Modify: `server/_core/emailAuth.ts`
- Create: `server/_core/oauthProviders.ts`
- Modify: `server/_core/index.ts`
- Modify: `.env.example` and `README.md`
- Test: `server/oauthProviders.test.ts`

**Interfaces:**
- Consumes: `oauthIdentities` and the existing `users` table from Task 1.
- Produces: Express route `GET /api/auth/:provider/start` and provider callbacks (`GET /api/auth/google/callback`; `POST /api/auth/apple/callback` for Apple's `form_post` response), where `provider` is `google | apple`; optional `intent=link` is allowed only for a currently authenticated user.
- Produces: shared `issueSession(userId: number): Promise<string>` and `sessionCookieOptions(req: Request)` helpers for issuing the existing application session.

- [ ] **Step 1: Write provider-flow tests**

  In `server/oauthProviders.test.ts`, use an injected fake OIDC client to test state/nonce mismatch rejection, invalid provider claims rejection, missing-configuration redirect, first-time identity creation (including Apple's missing-email first response), returning identity sign-in, same-email/no-auto-link behavior, identity-already-linked rejection, and rejection of an unsafe `next` URL.

- [ ] **Step 2: Run tests and confirm they fail**

  Run: `pnpm exec vitest run server/oauthProviders.test.ts`
  Expected: FAIL because provider route and identity handling are not implemented.

- [ ] **Step 3: Add the maintained OIDC dependency**

  Add `openid-client` using pnpm and retain the generated `package.json` and `pnpm-lock.yaml` changes. Use its discovery, authorization-code, PKCE, and ID-token validation APIs; do not hand-roll token signature validation.

- [ ] **Step 4: Share the existing session helpers**

  Export the existing email-session signing and cookie-option behavior from `server/_core/emailAuth.ts` as `issueSession` and `sessionCookieOptions(req)`. Keep the cookie name, lifetime, `AUTH_SECRET` requirement, and security attributes unchanged.

- [ ] **Step 5: Implement provider identity resolution and routes**

  In `server/_core/oauthProviders.ts`, discover Google/Apple from server-only configuration, create authorization requests with state, nonce, and PKCE, validate callbacks, and resolve users transactionally using `(provider, subject)`. A new provider identity creates one local user with a generated `openId` and one identity row; an existing mapping signs in that user. Never attach an unlinked identity based only on matching email. Require an authenticated session for link intent and reject an identity owned by another user. Reuse `issueSession` after successful login/link. Use a short-lived `Secure`, `HttpOnly`, `SameSite=None` state cookie so Apple's cross-site `form_post` callback can validate state; clear it after one use. Redirect configuration and identity conflicts to a controlled same-origin login/account URL with an error code, not raw provider errors.

- [ ] **Step 6: Register routes and document provider setup**

  Register provider routes in `server/_core/index.ts`. Add empty variable names for Google client ID/secret/redirect URL and Apple client ID/team ID/key ID/private key/redirect URL to `.env.example`. Document provider console setup and exact callback URLs in `README.md`; do not include secret values.

- [ ] **Step 7: Verify provider-flow tests and type check**

  Run: `pnpm exec vitest run server/oauthProviders.test.ts`
  Expected: PASS, including invalid callback and account-collision cases.
  Run: `pnpm run check`
  Expected: PASS.

### Task 3: Add phone editing and registration persistence

**Files:**
- Modify: `server/_core/emailAuth.ts`
- Modify: `server/routers.ts`
- Modify: `client/src/pages/Login.tsx`
- Modify: `client/src/pages/Account.tsx`
- Test: `server/authProfile.test.ts`

**Interfaces:**
- Consumes: `normalizePhone(value: string): string | null` from Task 1.
- Produces: protected `account.updatePhone({ phone: string }): { phone: string | null }`; an empty string clears the phone.
- Produces: email registration accepts an optional `phone` field and saves its normalized value.

- [ ] **Step 1: Write profile and registration tests**

  In `server/authProfile.test.ts`, test that unauthenticated phone updates are rejected, authenticated valid input is stored normalized, empty input clears to `NULL`, invalid input is rejected, and email registration persists the optional normalized phone.

- [ ] **Step 2: Run tests and confirm they fail**

  Run: `pnpm exec vitest run server/authProfile.test.ts`
  Expected: FAIL because the phone mutation and registration field are not implemented.

- [ ] **Step 3: Add the protected phone mutation**

  Add `account.updatePhone` in the existing `account` router in `server/routers.ts`; validate with `normalizePhone`, update only `ctx.user.id`, and return the normalized stored value.

- [ ] **Step 4: Persist optional phone on email registration**

  Extend `/api/auth/register` validation and its user insert in `server/_core/emailAuth.ts` to accept optional `phone`, store `normalizePhone(phone)`, and preserve existing behavior when omitted.

- [ ] **Step 5: Add signup and profile controls**

  Add an optional phone input only in registration mode in `client/src/pages/Login.tsx` and include it in the registration request. In `client/src/pages/Account.tsx`, add an editable phone field and save it through `account.updatePhone`; invalidate `auth.me` on success and show errors visibly.

- [ ] **Step 6: Verify focused tests and type check**

  Run: `pnpm exec vitest run server/authProfile.test.ts server/phone.test.ts`
  Expected: PASS.
  Run: `pnpm run check`
  Expected: PASS.

### Task 4: Add provider actions and account linking UI

**Files:**
- Modify: `client/src/pages/Login.tsx`
- Modify: `client/src/pages/Account.tsx`

**Interfaces:**
- Consumes: provider start/callback routes from Task 2 and phone profile update from Task 3.
- Produces: buttons on both `/connexion` and `/inscription` that start Google or Apple sign-in; account page actions start authenticated provider linking.

- [ ] **Step 1: Add sign-in and registration provider actions**

  In `client/src/pages/Login.tsx`, render Google and Apple actions in both modes. Link to the corresponding provider start route while preserving only a safe same-origin `next` path. Read controlled error codes on return and show a visible, localized message if a provider is not configured or the callback reports an existing-email conflict.

- [ ] **Step 2: Add account linking actions**

  In `client/src/pages/Account.tsx`, add Google and Apple link actions that use `intent=link`. Keep phone editing available to accounts created through any provider.

- [ ] **Step 3: Run focused tests and production validation**

  Run: `pnpm exec vitest run server/oauthProviders.test.ts server/authProfile.test.ts server/phone.test.ts`
  Expected: PASS.
  Run: `pnpm run check`
  Expected: PASS.
  Run: `pnpm run build`
  Expected: Vite and server builds complete successfully.

### Task 5: Verify database migration and configured provider round trips

**Files:**
- No new source files; use the migration and configuration from Tasks 1 and 2.

**Interfaces:**
- Consumes: completed migration, OAuth routes, and documented provider configuration.
- Produces: deployment verification record in the task response; no credentials committed.

- [ ] **Step 1: Apply migration to a disposable or staging database**

  Set `DATABASE_URL` to that database and run `pnpm db:migrate`.
  Expected: `users.phone` is nullable and `oauth_identities` enforces unique provider/subject pairs.

- [ ] **Step 2: Configure staging provider callbacks**

  Set Google and Apple credentials in the deployment secret store and register the documented callback URLs with both providers.

- [ ] **Step 3: Verify browser flows**

  Confirm first-time Google and Apple users create accounts, returning identities sign in, existing email/password accounts still work, authenticated linking preserves one account, a matching unlinked email is never auto-merged, and phone can be added/cleared from both email registration and account profile.

---
