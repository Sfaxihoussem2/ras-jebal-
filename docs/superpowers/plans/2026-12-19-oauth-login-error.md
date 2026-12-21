# OAuth Login Error Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep users on the current page and show a useful, persistent error when OAuth login cannot start.

**Architecture:** Handle `startLogin()` failures in the shared `LoginPrompt` button handler and render a localized inline alert. Leave the OAuth flow and authorization logic unchanged.

**Tech Stack:** React, TypeScript, Sonner (remove its use from this handler), existing localization helpers.

**Spec:** `docs/superpowers/specs/2026-12-19-oauth-login-error-design.md`

## Global Constraints

- Preserve the existing OAuth flow when configured.
- Do not add redirects, authentication bypasses, or administrator access.
- Localize the alert for French, Arabic, and English.

## Review Focus

- Missing OAuth project ID or portal URL: show the configuration-specific message and preserve the current URL.
- Unexpected `Error`: show a useful error message without navigating.
- Non-`Error` thrown value: show a localized fallback without navigating.
- French, Arabic, and English locale: show the matching configuration message.
- Valid OAuth configuration: leave the current navigation and nonce flow unchanged.

---

### Task 1: Show OAuth startup errors inline

**Files:**
- Modify: `client/src/pages/directory/shared.tsx` (`LoginPrompt`)

**Interfaces:**
- Consumes: `startLogin(): void`, `Locale`, and the existing `tr` helper.
- Produces: a persistent, localized error rendered in `LoginPrompt` with `role="alert"` after a failed login attempt.

- [ ] **Step 1: Add inline error state and localized copy**

  In `LoginPrompt`, add local error state. On a caught startup error, set the state to the configuration-specific French, Arabic, or English message for `"Manus login is not configured"`; for other `Error` values, preserve the error message; for non-`Error` values, use a localized generic login-unavailable message.

- [ ] **Step 2: Replace the toast with the inline alert**

  Render the stored error next to the login button using `role="alert"`. Remove the `toast` import and keep the handler free of navigation or authentication changes.

- [ ] **Step 3: Verify**

  Run `npm run check` and `npm run build`.

  With OAuth config absent, click the button and confirm the inline alert is visible, the URL is unchanged, and the message matches the active locale. With config present, confirm the normal OAuth navigation still starts.
