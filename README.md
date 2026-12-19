# RAS JEBEL DIGITAL

React / Express / tRPC / Drizzle starter, adapted from the Sandbox web-db-user template.

- `pnpm dev`: development server; honors `PORT` (default 3000).
- `pnpm build` / `pnpm start`: build and serve `dist/index.js` and `dist/public/`.
- `pnpm db:migrate`: apply checked-in migrations. `pnpm db:push`: generate and apply new schema changes.
- `pnpm check` / `pnpm test`: types and application tests.

Start with the Webdev skill's default-template guide. Platform login, storage, payments and service contracts live in its shared references; read the relevant capability before extending its helper.

`server/_core/publicConfig.ts` exposes only named public runtime values. Private keys stay server-side. The platform serves managed `/manus-storage/` assets; the application does not register a second proxy.

Platform configuration is readable and editable through `webdev.config`. Default settings are initial values, not enforced constraints. The agent may modify the files, commands and configuration or follow the flexible guide for another stack.


## Email and password authentication

The application uses its own MySQL-backed email/password authentication. Google and Manus sign-in are not used by the login UI or authentication routes.

1. Configure `DATABASE_URL` for the existing MySQL database.
2. Generate a random secret with at least 32 characters and set it as `AUTH_SECRET`.
3. Apply the checked-in database migrations with `pnpm db:migrate`.
4. Start the application with `pnpm dev`.

New passwords are stored as scrypt hashes in the separate `email_credentials` table. Existing `users` rows are not deleted or overwritten. Existing accounts that have no password credential require a verified migration process before they can use password sign-in; registration intentionally prevents claiming an existing email address.
