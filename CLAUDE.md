# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands Reference

### Development
- **Start Development Server**: `npm run dev`
- **Build**: `npm run build`
- **Type Check**: `npm run check` (if available in package.json)
- **Linting**: `npm run lint`

### Testing
- **Run Tests**: `npm test`
- **Run a Specific Test**: `npm test -- <path/to/test>`

## High-Level Architecture

This repository is a full-stack TypeScript application with a clear separation between client and server logic.

### Frontend (client/)
- **Framework**: React with `wouter` for routing.
- **State/Data**: Uses `trpc` to communicate with the backend.
- **Pages**: Defined in `client/src/pages/`. Each file corresponds to a route in `client/src/App.tsx`.
- **Global Contexts**: The app uses providers such as `ThemeProvider` (see [App.tsx](client/src/App.tsx#L55)) to manage global state.

### Backend (server/)
- **API**: Built using `trpc`. The main router is defined in [server/routers.ts](server/routers.ts).
- **External Data**: Data fetching from external sources is handled in [server/externalData.ts](server/externalData.ts).
- **Database Access**: Internal database interactions are performed via imports from [server/db.ts](server/db.ts).

### Shared (shared/)
- **Types and Constants**: Shared types and constants (like `rasJebelTypes.ts`) are stored in `shared/`. This ensures type safety across both frontend and backend.


## Shared skills library

Use `skills/adapters/CLAUDE.md` for the portable skills registry and safety rules. The complete guide manifest is `skills/manifest.json`; activate only the skill relevant to the current task and keep downloaded repositories under `skills/vendor/`.
