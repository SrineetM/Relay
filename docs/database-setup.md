# Relay database setup

## Read-only preflight

1. Keep `DATABASE_MIGRATION_URL` in the ignored `.env.local`. Use the Supabase **Session pooler** URL for the migration login. Leave the Data API disabled.
2. In Supabase, open **Database → Settings → SSL Configuration** and download the database CA certificate. Set `DATABASE_CA_CERT` in `.env.local` to the complete PEM, including the BEGIN and END lines. Node supports a quoted multiline value. The scripts also accept literal `\n` separators. The certificate is public. Keep connection URLs and passwords private. [Supabase SSL configuration](https://supabase.com/docs/guides/platform/ssl-enforcement)
3. Run `node scripts/check-db.mjs`. It verifies the certificate chain and pooler hostname, then reports whether `auth.users`, the `relay` schema, and the `relay_runtime` role exist without printing the connection string. If Relay objects already exist, reconcile them with the migration history before applying anything.

## Migration review and approval

[0000_relay_foundation.sql](../drizzle/0000_relay_foundation.sql) creates the private schema, the `record_kind` enum, five tables, five primary keys, six foreign keys, seven unique constraints, five checks and two pagination indexes. It explicitly revokes schema, table and enum access from `PUBLIC` and the Supabase Data API roles. The two owner foreign keys reference the existing `auth.users(id)`. Drizzle only manages the `relay` schema definition. The generated SQL contains no Auth or storage DDL.

The import foreign key cascades record removal during administrative cleanup. A brief's record link prevents an administrator from deleting an import while a saved brief still references one of its records. Hard deletion of a brief cascades to its children. The app's future soft-delete transaction will clear the brief and remove its children explicitly.

After approval and a passing preflight, use `npm exec -- drizzle-kit migrate` with the migration connection. Use a disposable database or Supabase development project for the first application if available. Run migrations with Drizzle Kit consistently so its migration journal stays in sync.

## Runtime role and transaction pooler

1. After approval and migration, run [runtime-role.sql](../server/db/runtime-role.sql) as the migration administrator. It creates `relay_runtime` with login initially disabled and grants only the Relay schema and enum usage and table operations used by the app. It grants no permissions on `auth.users`. Continue to derive user IDs from verified Supabase Auth sessions.
2. Generate a strong random role password in a password manager. In an administrator `psql` session, use `\password relay_runtime` and enter it at the concealed prompt. Then run `ALTER ROLE relay_runtime LOGIN;`. Connect as the administrator using a password prompt or a protected password file so the password stays out of arguments and SQL history. [PostgreSQL psql password command](https://www.postgresql.org/docs/current/app-psql.html)
3. In the Supabase **Connect** dialog, copy the **Transaction pooler** host, database name and project reference. Use the shared pooler port `6543` and replace the username with `relay_runtime.<project-ref>`. URL-encode the password and save the URL as `DATABASE_URL` in `.env.local` using this shape. [Supabase pooler connection strings](https://supabase.com/docs/guides/database/connecting-to-postgres)

   ```text
   DATABASE_URL=postgresql://relay_runtime.<project-ref>:<encoded-password>@<pooler-host>:6543/<database>
   ```

4. Run `node scripts/check-db.mjs runtime` to confirm that the runtime credential connects as `relay_runtime` and can query the Relay schema. The application client uses verified TLS and disables prepared statements for the transaction pooler. For deployment, supply `DATABASE_URL`, `DATABASE_CA_CERT` and `CURSOR_SECRET` as server-side environment variables. Keep the migration URL out of the deployed runtime.
