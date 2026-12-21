# TASK 06 — Découvrir: local discovery, community, news & tourism

## Initial audit

- Branch confirmed as `desloppify-code-health`.
- Existing npm scripts are `npm run check`, `npm test`, and `npm run build` (plus development/database scripts). No branch switch, reset, cleanup, commit, or push was performed.
- The shared marketplace header already contained a responsive Découvrir menu with links for nearby, influencers, news, heritage, nature/tourism, and bons plans, including locale-aware labels and active-state handling.
- Existing tRPC reads and curated Ras Jebel datasets already existed for community organizations, influencers, news, heritage, and recommendations. Existing Google Maps helpers and `GoogleMapsButton` were reused.
- `/patrimoine` and `/nature-tourisme` already had dedicated pages. `/a-proximite`, `/influenceurs`, `/actualites`, and `/bons-plans` were still routed to the generic placeholder page.
- The existing news submission path wrote directly to `server/data/community-news.json` and returned the new item in the public feed, so it did not satisfy pending moderation.
- The Miro board URL was opened but Miro returned an authenticated loading state with 401/403 responses. No additional board-specific facts were invented beyond the supplied task and existing project data.

## Implemented

### Discovery sections and routes

- `/a-proximite` now renders searchable association, community, and local media cards with category, address, phone, social links, and Google Maps directions.
- `/influenceurs` now renders searchable official local pages/media cards with platform/category and external links.
- `/actualites` now renders the existing curated feed plus approved community submissions, with search and source attribution.
- `/patrimoine` keeps the existing four JCI-attributed heritage places and Maps/source actions.
- `/nature-tourisme` keeps the existing six-place natural/tourism structure and only displays coordinates where the existing data has them.
- `/bons-plans` now renders recommendation places from the existing curated recommendations API rather than the commercial offers list.
- All new pages reuse the existing header/footer, locale handling, responsive layout, and Maps helper.

### News submission and moderation

- Added `news_submissions` with submitter, source, content, media, status, rejection reason, moderator, and review timestamp fields.
- `catalog.submitNews` validates and stores submissions as `pending`.
- `catalog.news` publishes only approved database submissions alongside existing curated/API-backed news.
- Added protected moderator procedures `catalog.newsSubmissions` and `catalog.moderateNews`.
- Added `/admin/actualites` with pending/approved/rejected filters, source review, approval, and rejection reason confirmation.
- Normal users cannot approve or publish submissions because moderation procedures use the existing `moderatorProcedure` server check.

## Files

- Updated [client/src/App.tsx](../../client/src/App.tsx), [server/routers.ts](../../server/routers.ts), [server/db.ts](../../server/db.ts), [drizzle/schema.ts](../../drizzle/schema.ts), and [drizzle/meta/_journal.json](../../drizzle/meta/_journal.json).
- Added [client/src/pages/DiscoveryDirectory.tsx](../../client/src/pages/DiscoveryDirectory.tsx), [client/src/pages/News.tsx](../../client/src/pages/News.tsx), [client/src/pages/NewsAdmin.tsx](../../client/src/pages/NewsAdmin.tsx), and [drizzle/0008_news_submissions.sql](../../drizzle/0008_news_submissions.sql).

## Maps and data limitations

- Google Maps actions use the existing URL builder and verified coordinates/query data already present in the repository.
- The current heritage, nature, association, influencer, and recommendation datasets remain curated project data exposed through server APIs; no fabricated organizations, ratings, follower counts, coordinates, or contacts were added.
- The existing Miro board could not be inspected because the browser session was not authorized for the board.
- No Excel task tracker was found in the repository, so no duplicate tracker was created.

## Tests and actual results

- `npm run check`: not executed successfully; `npm` is unavailable on PATH.
- `npm test`: not executed successfully; `npm` is unavailable on PATH.
- `npm run build`: not executed successfully; `npm` is unavailable on PATH.
- `git diff --check`: passed for the working tree changes inspected.
