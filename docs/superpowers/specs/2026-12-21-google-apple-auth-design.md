# Google and Apple Sign-In Design

## Intent

Let people register and sign in with Google or Apple from the existing
connection and registration pages, while preserving email/password accounts.
Collect an optional phone number as profile contact information.

## Goals

- Show Google and Apple sign-in actions on `/connexion` and `/inscription`.
- Create an account on a provider's first successful sign-in and sign in returning
  provider identities.
- Preserve the existing email/password registration, login, and session cookie.
- Let users optionally add or update their phone number during email registration
  and from their account profile. Social sign-in must not require a phone number.
- Safely link Google/Apple identities to an already authenticated account.

## Non-goals

- Phone-number sign-in, SMS/call verification, MFA, or account recovery by phone.
- Migrating the application to a hosted identity service.
- Automatically merging accounts solely because provider and account emails match.
- Removing or changing email/password authentication.

## Current constraints

- `/connexion` and `/inscription` share `client/src/pages/Login.tsx` and use the
  `/api/auth/login` and `/api/auth/register` endpoints.
- The running server authenticates through the application's `AUTH_SECRET` JWT
  cookie. The old Manus OAuth callback is not registered at server startup.
- `users` has no phone field and email is nullable. Password credentials live in
  `email_credentials`.
- Google OAuth client credentials and Apple Sign in configuration must be
  supplied by the deployer. Do not commit credentials.

## Approaches

1. **Provider OAuth in this application (selected).** Add Google and Apple OAuth
   start/callback flows, validate provider responses, and issue the existing
   application session. This preserves current accounts and session behavior,
   while requiring provider setup and callback URLs.
2. **Move to a hosted identity service (not selected).** This provides provider
   login but changes account/session ownership and requires a broader migration
   of existing users.

## Design

- Add Google and Apple actions to both modes of the shared login/registration
  page. Provider sign-in is an account-creation path for new users and a login
  path for identities already registered with that provider.
- Use a maintained OAuth/OIDC client and provider configuration on the server.
  Bind each authorization request to a short-lived, single-use state/nonce;
  validate callback state, issuer, audience, signature, and nonce before using
  provider identity data. Missing provider configuration must return a clear
  actionable error, not a broken redirect.
- Store provider identities in a dedicated table keyed uniquely by provider and
  provider subject, associated with `users.id`. Create provider users and their
  identity mapping transactionally. Issue the existing application session
  cookie after successful sign-in.
- Do not silently link accounts by matching email. A user who is already signed
  in can link a provider from their account page; reject an identity already
  linked to another account. If an unlinked provider email matches an existing
  account, show a clear sign-in/link instruction instead of merging accounts.
- Add a nullable phone column to `users`. Add an optional phone input to the
  email registration form and an edit/save control on the account page. Use the
  same profile control for people who signed up with Google or Apple. Trim and
  validate input on the server; accept local 8-digit Tunisian numbers and
  international numbers, and normalize to E.164 (using `+216` for local
  Tunisian numbers). Empty input stores `NULL`. Phone is profile contact
  information only and does not affect authentication.
- Add a database migration for the identity table and phone column. Keep provider
  secrets in server environment variables and document the expected Google and
  Apple callback URLs and required configuration names.
- Preserve French UI wording used by the current connection page and surface
  provider/setup errors visibly. Keep existing email/password behavior intact.

## Verification

- Focus tests on OAuth state/nonce validation, provider identity reuse and
  duplicate-link rejection, transactional first-user creation, missing
  configuration, and phone validation/update.
- Run the repository type check, focused auth tests, and production build.
- Provider round trips require externally configured Google and Apple
  credentials; verify those in the deployment environment before enabling the
  buttons in production.
