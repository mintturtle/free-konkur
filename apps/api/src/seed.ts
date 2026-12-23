import { readdir, readFile } from "node:fs/promises";
import Ajv from "ajv";
import { sql } from "drizzle-orm";
import { db, client, questions } from "./db";
import { normalize } from "./search";
import type { Question } from "../../questions";
const data = new URL("../../../data/", import.meta.url);
const validate = new Ajv().compile<Question>(
  JSON.parse(await readFile(new URL("question.schema.json", data), "utf8")),
);
const folder = new URL("questions/", data);
const rows = await Promise.all(
  (await readdir(folder))
    .filter((f) => f.endsWith(".json"))
    .map(async (file) => {
      const q: unknown = JSON.parse(
        await readFile(new URL(file, folder), "utf8"),
      );
      if (!validate(q) || file !== q.id + ".json")
        throw Error(file + JSON.stringify(validate.errors));
      if (q.passageId) {
        q.passage = (
          await readFile(
            new URL("passages/" + q.passageId + ".txt", data),
            "utf8",
          )
        ).trim();
        if (!q.passage) throw Error("Empty passage for " + file);
      }
      const fields = {
        text: normalize([q.text, q.code, q.passage].join("|")),
        options: normalize(q.options.join("|")),
        subject: normalize(q.subject),
        topic: normalize(q.topic),
        tags: normalize((q.tags ?? []).join("|")),
      };
      return {
        id: q.id,
        body: q,
        fields,
        search: [
          normalize(q.id),
          q.year,
          q.number,
          ...Object.values(fields),
        ].join("|"),
      };
    }),
);
try {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`CREATE TABLE IF NOT EXISTS questions (id text PRIMARY KEY, body jsonb NOT NULL, search text NOT NULL)`,
    );
    await tx.execute(
      sql`ALTER TABLE questions ADD COLUMN IF NOT EXISTS fields jsonb NOT NULL DEFAULT '{}'::jsonb`,
    );
    await tx
      .insert(questions)
      .values(rows)
      .onConflictDoUpdate({
        target: questions.id,
        set: {
          fields: sql`excluded.fields`,
          body: sql`excluded.body`,
          search: sql`excluded.search`,
        },
      });
  });
  console.log("Loaded", rows.length, "questions");
} finally {
  await client.end();
}
