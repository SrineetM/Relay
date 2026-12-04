import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import postgres from "postgres";

const runtime = process.argv[2] === "runtime";
const variable = runtime ? "DATABASE_URL" : "DATABASE_MIGRATION_URL";
let connection;

try {
  if (existsSync(".env.local")) {
    loadEnvFile(".env.local");
  }
  const url = process.env[variable];
  if (!url) {
    console.error(`${variable} is not set.`);
    process.exitCode = 1;
  } else {
    connection = postgres(url, {
      ssl: {
        ca: process.env.DATABASE_CA_CERT?.replaceAll("\\n", "\n"),
        rejectUnauthorized: true,
      },
      prepare: false,
      connect_timeout: 10,
      max: 1,
    });

    if (runtime) {
      const [result] = await connection`
        select current_user = 'relay_runtime' as runtime_role
      `;
      if (!result.runtime_role) {
        console.error("DATABASE_URL did not connect as relay_runtime.");
        process.exitCode = 1;
      } else {
        await connection`select 1 from relay.sample_imports limit 0`;
        console.log("PASS: Runtime connection and Relay schema access.");
      }
    } else {
      const [result] = await connection`
        select to_regclass('auth.users') is not null as auth_users,
               to_regnamespace('relay') is not null as relay_schema,
               exists (select 1 from pg_roles where rolname = 'relay_runtime') as runtime_role
      `;
      console.log("PASS: Migration connection over verified TLS.");
      console.log(`auth.users exists: ${result.auth_users}`);
      console.log(`Relay schema exists: ${result.relay_schema}`);
      console.log(`Relay runtime role exists: ${result.runtime_role}`);
      if (!result.auth_users) process.exitCode = 1;
    }
  }
} catch (error) {
  const code = typeof error?.code === "string" && /^[A-Z0-9_]{1,40}$/.test(error.code)
    ? ` (${error.code})`
    : "";
  console.error(`Database check failed for ${variable}${code}.`);
  process.exitCode = 1;
} finally {
  await connection?.end({ timeout: 2 });
}
