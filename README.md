# Relay

Relay is a private workspace for preparing for a specialist visit. Review fictional health records from three providers, choose the records relevant to an upcoming appointment, and organize them with your own questions in a printable visit brief.

## What Relay does

- Sign up and sign in with email and password to access your own workspace.
- Import one bundled fictional health history. Repeating an import returns the existing records.
- Browse visits and lab results, combine date, type, and provider filters, and open record details.
- Create, edit, reorder, and delete visit briefs. Each brief holds up to six records and five questions. Relay detects conflicting edits when a brief has changed since it was opened.
- Preview the latest saved brief and use the browser to print it or save it as a US Letter PDF.

Relay was built for UNC’s COMP 426 final project. Use its bundled fictional records for the demo and keep real patient information out of demo briefs.

## Technology stack

Next.js App Router, React, and TypeScript power the application. The interface uses Tailwind CSS, shadcn/ui, and Lucide. tRPC, TanStack Query, and Zod handle typed requests, asynchronous data fetching, and validation. Supabase provides Auth and PostgreSQL, with Drizzle ORM and Postgres.js for server-side database access.

## Run locally

1. Use Node.js 24.x and npm. From the repository root, run `npm ci`.
2. Copy [`.env.example`](.env.example) to `.env.local` and fill in the settings below. Keep the file local.
3. Set up a Supabase project for the demo. Enable email/password sign-ups, disable email confirmation for the class demo, and keep the Data API disabled. Follow the [database setup guide](docs/database-setup.md) to verify the connection, apply the reviewed migration to your development database, and provision the restricted runtime role.
4. Run `node scripts/check-db.mjs runtime` to verify the runtime connection over TLS.
5. Run `npm run dev` and open [localhost:3000](http://localhost:3000). Create a demo account, import the sample records in the workspace, and save a brief with at least one selected record or question to enable printing.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL from the Supabase dashboard. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key for Supabase Auth. |
| `DATABASE_URL` | Server-only PostgreSQL URI for the `relay_runtime` role through the Supabase transaction pooler. |
| `DATABASE_MIGRATION_URL` | Administrator URI through the session pooler for Drizzle migrations and the migration preflight. |
| `DATABASE_CA_CERT` | Supabase database CA certificate as PEM. See the [database setup guide](docs/database-setup.md) for formatting. |
| `CURSOR_SECRET` | Server-only secret for signing pagination cursors. Generate 32 random bytes and encode them as hex or Base64. |

Use the runtime URI for the application. Keep the migration URI in the administrator’s environment and provide it only when running migration or preflight commands.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run lint` | Check source files with ESLint. |
| `npm run typecheck` | Generate Next.js route types and check TypeScript. |
| `npm test` | Run the existing regression tests. |
| `npm run build` | Create a production build. |
| `npm start` | Run the production build locally. |

## Project layout

- `app/` contains routes, including the protected workspace, brief editor, print view, and tRPC endpoint.
- `components/` contains Relay’s UI and shared primitives.
- `lib/` contains shared contracts and client integrations.
- `server/api/` contains authenticated tRPC procedures. `server/db/` contains the database schema and server-only connection.
- `drizzle/` contains SQL migrations and their metadata, and `tests/` contains regression tests.
