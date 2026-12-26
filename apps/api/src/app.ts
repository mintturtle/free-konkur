import { registerBugReports } from "./bug-reports";
import { registerCollections } from "./collections";
import Fastify from "fastify";
import limit from "@fastify/rate-limit";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { db, questions as q } from "./db";
import { searchTerms } from "./search";
export function buildApi() {
  const app = Fastify();
  app.register(limit, { max: 120, timeWindow: "1 minute" });
  registerCollections(app);
  registerBugReports(app);
  const subject = sql<string>`${q.body}->>'subject'`;
  const topic = sql<string>`${q.body}->>'topic'`;
  const year = sql<number>`(${q.body}->>'year')::int`;
  const number = sql<number>`(${q.body}->>'number')::int`;
  app.get<{
    Querystring: {
      q?: string;
      subject?: string[];
      topic?: string[];
      field?: string[];
      number?: number[];
      year?: number[];
      ids?: string;
      page?: number;
    };
  }>(
    "/v1/questions",
    {
      schema: {
        querystring: {
          type: "object",
          properties: {
            q: { type: "string", maxLength: 200 },
            subject: {
              type: "array",
              maxItems: 200,
              items: { type: "string", maxLength: 100 },
            },
            topic: {
              type: "array",
              maxItems: 200,
              items: { type: "string", maxLength: 200 },
            },
            field: {
              type: "array",
              maxItems: 6,
              items: {
                type: "string",
                enum: ["all", "text", "options", "subject", "topic", "tags"],
              },
            },
            year: { type: "array", maxItems: 100, items: { type: "integer" } },
            number: {
              type: "array",
              maxItems: 200,
              items: { type: "integer", minimum: 1, maximum: 100000 },
            },
            ids: { type: "string", maxLength: 4000 },
            page: { type: "integer", minimum: 1, maximum: 100000 },
          },
        },
      },
    },
    async ({ query }) => {
      const terms = searchTerms(query.q ?? "");
      const fields = query.field ?? [];
      const all = !fields.length || fields.includes("all");
      const subjects = query.subject?.filter(Boolean);
      const topics = query.topic?.filter(Boolean);
      const matches = (target: ReturnType<typeof sql>) =>
        or(...terms.map((t) => sql`strpos(${target},${t})>0`));
      const indexed = (key: string) => sql`${q.fields}->>${key}::text`;
      const where = and(
        all
          ? matches(sql`${q.search}`)
          : or(...fields.map((key) => matches(indexed(key)))),
        topics?.length ? inArray(topic, topics) : undefined,
        query.number?.length ? inArray(number, query.number) : undefined,
        subjects?.length ? inArray(subject, subjects) : undefined,
        query.year?.length ? inArray(year, query.year) : undefined,
        query.ids !== undefined
          ? inArray(q.id, query.ids.split(","))
          : undefined,
      );
      const [rows, facets, numbers, total] = await Promise.all([
        db
          .select({ body: q.body })
          .from(q)
          .where(where)
          .orderBy(
            query.ids
              ? sql`array_position(string_to_array(${query.ids}, ','),${q.id})`
              : terms.length && all
                ? sql`case
              when ${q.id}=${terms[0]} then 0
              when ${matches(indexed("topic"))} then 1
              when ${matches(indexed("tags"))} then 2
              when ${matches(indexed("text"))} then 3
              when ${matches(indexed("options"))} then 4
              else 5 end`
                : sql`${year} desc`,
            sql`${year} desc`,
            number,
            q.id,
          )
          .limit(query.ids ? 200 : 20)
          .offset(query.ids ? 0 : ((query.page ?? 1) - 1) * 20),
        db
          .selectDistinct({ subject, topic, year })
          .from(q)
          .orderBy(subject, topic, year),
        db.selectDistinct({ number }).from(q).orderBy(number),
        db.$count(q, where),
      ]);
      return {
        items: rows.map((r) => r.body),
        subjects: [...new Set(facets.map((r) => r.subject))],
        numbers: numbers.map((r) => r.number),
        facets,
        total,
      };
    },
  );
  app.get<{ Params: { id: string } }>(
    "/v1/questions/:id",
    async (req, reply) => {
      const [row] = await db.select().from(q).where(eq(q.id, req.params.id));
      return row?.body ?? reply.code(404).send({ error: "Question not found" });
    },
  );
  return app;
}
