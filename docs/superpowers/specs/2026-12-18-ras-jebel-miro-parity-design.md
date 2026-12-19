# RAS JEBEL Miro Parity and Production Completion Design

**Date:** 2026-12-18
**Branch:** `desloppify-code-health`
**Reference:** Miro frame `Arborescence du site (branche desloppify-code-health)` and the existing RAS JEBEL codebase.

## Intent

Complete the existing RAS JEBEL DIGITAL project so the implemented experience matches the Miro sitemap and feels comparable to a polished local-services portal such as Bizerte Connect, while preserving current working functionality. The work combines three modes: staged vertical delivery, broad visual parity, and production-grade persistence wherever the current requirements and data contracts are sufficiently defined.

## Goals

- Replace important placeholder routes with useful responsive pages and real empty/data states.
- Preserve the current React/Express/tRPC/Drizzle architecture and existing functional pages.
- Implement shared navigation, discovery, search, language direction, favorites, account, marketplace, real estate, public services, local professionals, projects, news, tourism, and administrative workflows represented in Miro.
- Add Bizerte Connect outbound linking to relevant real-estate listings without copying or misrepresenting third-party data.
- Use existing snapshots and database procedures where they are real; do not invent live business data.
- Add tests and run typecheck, unit tests, production build, and relevant route/API checks.

## Non-goals

- Do not publish or deploy the application.
- Do not silently change external service credentials, production databases, or payment providers.
- Do not claim live reservations, live stock, reviews, payment settlement, or third-party data synchronization unless the required tables, provider contracts, and verification rules exist.
- Do not replace the existing design system or rewrite the application in another framework.

## Anti-goals

- Do not make every route look complete with fake content while leaving core interactions non-functional.
- Do not remove existing routes or data flows merely to simplify implementation.
- Do not create a second proxy, duplicate auth system, or unverified external-data importer.

## Approaches considered

### Approach A: vertical production slices

Implement the work in coherent slices, each with UI, server procedures, data requirements, responsive behavior, translations, and tests. This reduces regression risk and leaves the project usable after every slice.

### Approach B: fast visual parity

Remove the visible placeholder experience early by building the missing route shells, navigation, layouts, and explicit empty states. This improves the whole-site experience quickly while each route is subsequently connected to real data.

### Approach C: production completion

Add persistence and business workflows for accounts, favorites, orders, reservations, moderation, projects, news, and real estate where the existing schema and requirements support them. Unsupported business rules remain explicit and are not fabricated.

### Selected combined approach

Use A as the delivery order, B inside every slice to remove placeholder routes and establish the Miro information architecture, and C for persistence and workflow completion. This is the user-approved direction.

## Delivery order

1. **Foundation and parity shell:** consolidate shared header/footer/navigation/search/language behavior, mobile navigation, account/favorites entry points, route metadata, and reusable directory/list/detail patterns.
2. **Marketplace and commerce:** complete marketplace filters, product detail, cart persistence, order creation/status display, user-facing empty/error states, and tests. Preserve cash-on-delivery unless a payment provider is explicitly configured.
3. **Real estate and Bizerte Connect:** complete listings, filters, create/detail/report flows, contact actions, responsive cards, and an explicit outbound Bizerte Connect link where specified by Miro.
4. **Services and daily utilities:** complete public services, pharmacies, buses, prayer times/preferences, weather, map/contact actions, and accessible loading/error states.
5. **Professionals and discovery:** replace generic directory placeholders with reusable category pages for providers, beauty, health, event services, accommodation, car rental, transport, jobs, events, culture, tourism, heritage, nearby discovery, offers, and influencers.
6. **Community and administration:** complete projects, news submission/moderation, reservations, merchant registration, admin data views, reports, and role-aware states using existing procedures.
7. **Quality and hardening:** add missing translations, accessibility fixes, responsive verification, route/API tests, typecheck, build, and a final Miro-versus-code audit.

## Data and business-rule calls

- Reuse existing tRPC and Drizzle procedures before introducing new ones.
- Add schema changes only when a Miro requirement needs persistence and the behavior can be defined without guessing.
- Use clear empty states for features that need a business decision, such as reviews, queues, live stock, payment settlement, or verified delivery availability.
- For third-party links such as Bizerte Connect, use a clearly labeled outbound link and preserve source attribution.
- Keep Arabic as RTL and French/English as LTR; centralize strings where practical rather than adding isolated translations.
- Keep user-created changes in the current working tree and do not reset or overwrite unrelated work.

## Success criteria

- The major Miro route groups have an implemented page or an honest, intentional state rather than a generic placeholder.
- Existing working catalog, real-estate, prayer, project, news, reservation, and order functionality still works.
- Important flows have server-backed behavior or a clearly documented unavailable state.
- `pnpm check`, `pnpm test`, and `pnpm build` pass, with targeted tests added for new behavior.
- The final review identifies any remaining requirements that are blocked by missing business rules or external credentials.
