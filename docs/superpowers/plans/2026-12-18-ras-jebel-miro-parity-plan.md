# RAS JEBEL Miro Parity Implementation Plan

## Working rules

Work only on the current `desloppify-code-health` branch. Preserve unrelated user changes, especially the existing untracked `.claude/` directory. Do not publish, reset, or replace the repository. Use the existing React/Express/tRPC/Drizzle stack, existing design tokens, and the current data-verification policy.

## Phase 1 — shared product shell and route parity

1. Inspect `marketplace.tsx`, `Home.tsx`, and the shared data hooks to identify reusable header, footer, filter, empty-state, and card patterns.
2. Add a route metadata/configuration model for the Miro page groups so title, intro, category, CTA, and data source are not hard-coded across placeholder pages.
3. Replace the most visible `DirectoryPage` routes with reusable directory pages backed by existing tRPC data: nearby, offers, providers, news, public-service categories, discovery, and local professionals.
4. Add explicit links and source labels for Bizerte Connect, Med.tn, SRTB, and Google Maps where the existing data provides them.
5. Add/adjust focused component tests for route selection, locale rendering, and empty/error states.
6. Run `pnpm check` and targeted tests.

## Phase 2 — marketplace and commerce

1. Audit cart state and server cart/order procedures against Miro’s product, cart, and order requirements.
2. Persist cart state for authenticated users without breaking the existing local cart behavior for guests.
3. Improve product detail, comparison, favorites affordances, and order status pages using existing data contracts.
4. Keep payment as cash-on-delivery unless a configured provider and business rule are present.
5. Add tests for cart synchronization, quantity changes, order creation validation, and empty states.
6. Run typecheck, tests, and production build.

## Phase 3 — real estate and Bizerte Connect

1. Audit `Immobilier`, `ImmobilierListings`, `ImmobilierAdd`, and `ImmobilierDetail` against the Miro requirements.
2. Complete filters for transaction type, property type, city, price, surface, bedrooms, seller type, and sorting.
3. Add the Bizerte Connect outbound link with clear source attribution and safe external-link behavior.
4. Verify create, update, delete, report, contact, and image-upload states against existing server procedures.
5. Add tests for filter serialization, detail rendering, and report/contact actions.

## Phase 4 — daily services and discovery

1. Audit and complete pharmacies, buses, prayers, weather, public services, heritage, nature/tourism, and map actions.
2. Replace generic placeholders with reusable list/detail sections and honest unavailable states.
3. Add accessible search, filtering, source links, phone links, directions, and responsive mobile behavior.
4. Add tests for external-data loading, source links, locale copy, and error states.

## Phase 5 — community, professionals, and administration

1. Replace the remaining generic routes for jobs, events, culture, accommodation, car rental, transport, beauty, health, event services, and provider pages with category-aware pages.
2. Reuse catalog and professional data where available; otherwise expose intentional submit/register flows rather than fake listings.
3. Complete project, news, reservation, merchant-registration, and moderation surfaces using existing procedures.
4. Add role-aware account/admin navigation and test unauthorized states.

## Phase 6 — quality and final audit

1. Add missing translations and check Arabic RTL layout plus French/English LTR layout.
2. Run formatting, typecheck, unit tests, build, and a route smoke test.
3. Review accessibility basics: labels, keyboard paths, focus states, contrast, external links, and mobile navigation.
4. Compare the final route manifest against the Miro frame and update `TODO.md` with only genuinely blocked requirements.
5. Review the final diff and report changed files, checks, and remaining external/business-rule blockers.

## Verification commands

```powershell
pnpm check
pnpm test
pnpm build
```

Use targeted test commands during each phase before running the full suite. Do not claim a feature is production-ready if it depends on unavailable credentials, unconfigured external APIs, or unresolved business rules.
