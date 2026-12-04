import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env.local")) {
  loadEnvFile(".env.local");
}

const url = process.env.DATABASE_MIGRATION_URL;
const ca = process.env.DATABASE_CA_CERT?.replaceAll("\\n", "\n");

export default defineConfig({
  dialect: "postgresql",
  schema: "./server/db/schema.ts",
  schemaFilter: ["relay"],
  out: "./drizzle",
  ...(url ? { dbCredentials: { url, ssl: { ca, rejectUnauthorized: true } } } : {}),
});
