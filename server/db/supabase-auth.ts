import { pgSchema, uuid } from "drizzle-orm/pg-core";

// Foreign-key target only. This file is outside Drizzle Kit's schema entry point.
export const authUsers = pgSchema("auth").table("users", {
  id: uuid("id").primaryKey(),
});
