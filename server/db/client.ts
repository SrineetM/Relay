import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as relations from "./relations";
import * as schema from "./schema";
import { authUsers } from "./supabase-auth";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to use the Relay database.");
}

const client = postgres(databaseUrl, {
  ssl: {
    ca: process.env.DATABASE_CA_CERT?.replaceAll("\\n", "\n"),
    rejectUnauthorized: true,
  },
  prepare: false,
  max: 1,
});

export const db = drizzle(client, {
  schema: { ...schema, ...relations, authUsers },
});
