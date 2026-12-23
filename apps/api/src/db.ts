import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { pgTable, text, jsonb } from "drizzle-orm/pg-core";
import type { Question } from "../../questions";
export const client = postgres(
  process.env.DATABASE_URL ??
    "postgres://freekonkur:local-dev@127.0.0.1:55432/freekonkur",
);
export const db = drizzle(client);
export const questions = pgTable("questions", {
  id: text().primaryKey(),
  body: jsonb().$type<Question>().notNull(),
  fields: jsonb().$type<Record<string, string>>().notNull(),
  search: text().notNull(),
});
