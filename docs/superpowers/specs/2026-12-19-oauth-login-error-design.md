# OAuth login error design

## Intent

When OAuth login cannot start because its configuration is missing, tell the user clearly and leave them on the current page.

## Goals and constraints

- Show a persistent, accessible inline error in the shared `LoginPrompt`.
- Localize the message for French, Arabic, and English.
- Preserve the existing OAuth flow when configured.
- Do not add redirects, authentication bypasses, or administrator access.

## Approaches

- Keep the toast: it is transient and already exists, so it does not meet the request for a persistent message.
- Replace it with an inline alert: selected; it stays beside the login action and can be announced with `role="alert"`.
- Redirect to `/compte`: rejected because it hides the configuration failure and changes the current page.

## Design

Catch login-start failures in the button handler, map the missing OAuth configuration to a clear localized message, and render that message inline. Keep the user on the current page. No server, OAuth protocol, or authorization behavior changes.

## Verification

Run the TypeScript check and the focused test suite if an existing test covers `LoginPrompt`.
