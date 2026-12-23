import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { eq, inArray, sql } from "drizzle-orm";
import { pgTable, text, jsonb } from "drizzle-orm/pg-core";
import { db, questions } from "./db";

const snapshots = pgTable("collection_snapshots", {
  id: text().primaryKey(),
  ids: jsonb().$type<string[]>().notNull(),
});
export async function initializeCollections() {
  await db.execute(
    sql`CREATE TABLE IF NOT EXISTS collection_snapshots (id text PRIMARY KEY, ids jsonb NOT NULL)`,
  );
}
export function registerCollections(app: FastifyInstance) {
  app.post<{ Body: { ids: string[] } }>(
    "/v1/collections",
    {
      schema: {
        body: {
          type: "object",
          required: ["ids"],
          properties: {
            ids: {
              type: "array",
              minItems: 1,
              maxItems: 200,
              uniqueItems: true,
              items: { type: "string", pattern: "^[a-z0-9-]{1,64}$" },
            },
          },
        },
      },
    },
    async ({ body: { ids } }, reply) => {
      if (
        (await db.$count(questions, inArray(questions.id, ids))) !== ids.length
      )
        return reply.code(400).send({ error: "Unknown question" });
      const id = randomUUID();
      await db.insert(snapshots).values({ id, ids });
      return reply.code(201).send({ id });
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/collections/:id",
    async ({ params }, reply) => {
      const [row] = await db
        .select()
        .from(snapshots)
        .where(eq(snapshots.id, params.id));
      return row ?? reply.code(404).send({ error: "Collection not found" });
    },
  );
}
