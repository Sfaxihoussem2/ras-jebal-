# Website QA Audit — Ras Jebel Digital

- Repository: `Sfaxihoussem2/ras-jebal-`
- Audited branch: `desloppify-code-health`
- Audit date: 2026-12-20
- Scope of this commit: repository/static inspection only
- Status: **PARTIAL — browser execution and runtime verification are still required**

## Safety and scope

The audit was limited to reading the target branch and adding this report. No application source, database, migrations, production data, or existing feature was changed. No database command, seed, import, or destructive test was run.

## Architecture inspected

- Frontend: React 19 + TypeScript + Vite, under `client/src`.
- Routing: Wouter, configured in `client/src/App.tsx`.
- Backend: Express + tRPC, under `server/`.
- Database layer: Drizzle ORM + MySQL (`mysql2`).
- Existing scripts: `pnpm dev`, `pnpm build`, `pnpm check`, `pnpm test`.
- The route switch currently contains **98 Route declarations**, including the fallback route. This is a route declaration count, not proof that every route renders successfully.
- Existing Vitest configuration includes server-side `*.test.ts` and `*.spec.ts` files only.

## Tooling assessment

- Playwright is **not declared** in the root `package.json` dependencies or devDependencies.
- The root test command is `vitest run`; the current Vitest configuration is Node/server-focused and does not provide browser-driven UI coverage.
- A live browser session, a running application, and safe test accounts were not available during this repository-only inspection.
- Therefore no button click, route render, responsive viewport, browser console, network request, authentication flow, or end-to-end result is marked PASS or FAIL in this report. Those checks must not be inferred from source inspection.

## Initial findings

| ID | Area | Finding | Severity | Status |
|---|---|---|---|---|
| QA-001 | Automated UI testing | No root Playwright dependency/configuration or browser E2E suite is declared. Existing Vitest setup targets server tests. | High | Confirmed by repository configuration |
| QA-002 | Route coverage | 98 Wouter Route declarations exist. No browser route smoke test currently demonstrates that every route loads. | High | Coverage gap; runtime behavior unverified |
| QA-003 | Home page reusable button | `PillArrowButton` declares `onClick` optional. The five call sites found in the inspected Home page pass handlers, but the component contract permits future inert instances. | Low | Static observation; no observed broken button |
| QA-004 | Authentication | Login/register submit to `/api/auth/login` and `/api/auth/register`, include credentials, and display API errors. Successful navigation defaults to `/compte`. API/session behavior was not exercised. | Medium | Runtime verification pending |

## Required browser test matrix

The following checks remain **NOT RUN** until the app is started in a controlled local environment with a test database and test accounts:

1. Visit all 98 declared routes and verify render, expected content, and no unexpected redirects.
2. Enumerate visible buttons, links, tabs, dropdowns, dialogs, and forms on each page; exercise each safe action and verify its observable result.
3. Test login, registration, logout/session persistence, account/profile, favorites, alerts, and role-protected admin/pro routes using dedicated test accounts.
4. Test marketplace, product detail, cart, orders, local business details, provider pages, reservations, real-estate listing/detail/publish, offers, search, and filters.
5. Capture browser console errors and failed requests; classify expected 4xx responses separately from defects.
6. Test viewport widths 320, 375, 390, 430, 768, 1024, and 1440 CSS pixels.
7. Run `pnpm check`, `pnpm test`, and `pnpm build`; record exact command output and exit status.

## Safe execution requirements

- Use a disposable test database, never production credentials/data.
- Do not submit real orders, reservations, messages, or external contact actions.
- Stub or intercept payment, email, SMS, push, map, and other external side effects.
- Use test accounts with least-privilege roles.
- Preserve screenshots, traces, console logs, and network logs for reproducible failures.
- Do not report a control as working unless its expected behavior was observed in a browser.

## Final status

This is an initial static audit report, **not a completed end-to-end audit**. No runtime bug has been confirmed in this inspection, so no application code was changed. The next execution stage is to add/configure Playwright in the project environment, run the application against an isolated test database, execute the route and interaction matrix, then fix only reproducible defects and rerun the affected tests.
