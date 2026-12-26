import type { FastifyInstance } from "fastify";
import { client } from "./db";

export async function initializeBugReports(app: FastifyInstance) {
  await client`CREATE TABLE IF NOT EXISTS bug_reports (
    id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(),
    payload jsonb NOT NULL
  )`;
  const prune = () =>
    client`DELETE FROM bug_reports WHERE created_at < now() - interval '30 days'`;
  await prune();
  const timer = setInterval(() => {
    prune().catch(() => app.log.error("Bug report cleanup failed"));
  }, 3600000);
  timer.unref();
  app.addHook("onClose", async () => {
    clearInterval(timer);
  });
}

const signatures = {
  "image/png": "89504e470d0a1a0a",
  "image/jpeg": "ffd8ff",
  "image/webp": "52494646",
};
const maxBytes = 5 * 1024 * 1024;

export function registerBugReports(app: FastifyInstance) {
  app.post(
    "/v1/bug-reports",
    {
      bodyLimit: 7 * 1024 * 1024,
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    async ({ body }, reply) => {
      const invalid = () => reply.code(400).send({ code: "INVALID_REPORT" });
      const tooLarge = () => reply.code(413).send({ code: "REPORT_TOO_LARGE" });
      if (!body || typeof body !== "object") return invalid();
      const {
        reportId,
        description,
        screen,
        browser,
        screenshots = [],
      } = body as Record<string, unknown>;
      if (
        typeof reportId !== "string" ||
        !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(reportId) ||
        typeof description !== "string" ||
        !description.trim() ||
        [...description.trim()].length > 8000 ||
        description.includes("\0") ||
        typeof screen !== "string" ||
        !/^(bank|exam|error|ce-\d{4}-\d{1,3})$/.test(screen) ||
        typeof browser !== "string" ||
        !/^(unknown|(Chrome|Firefox|Edg|Version)\/\d{1,4})$/.test(browser) ||
        !Array.isArray(screenshots)
      )
        return invalid();
      if (screenshots.length > 3) return tooLarge();
      let total = 0;
      const images = [];
      for (const image of screenshots) {
        const { contentType, data } = image ?? {};
        if (
          typeof contentType !== "string" ||
          !Object.hasOwn(signatures, contentType) ||
          typeof data !== "string"
        )
          return invalid();
        const bytes = Buffer.from(data, "base64");
        total += bytes.length;
        if (total > maxBytes) return tooLarge();
        if (
          bytes.toString("base64") !== data ||
          !bytes
            .subarray(0, 8)
            .toString("hex")
            .startsWith(signatures[contentType as keyof typeof signatures]) ||
          (contentType === "image/webp" &&
            bytes.toString("hex", 8, 12) !== "57454250")
        )
          return invalid();
        images.push({ contentType, data });
      }
      const payload = JSON.stringify({
        description: description.trim(),
        screen,
        browser,
        screenshots: images,
      });
      try {
        const inserted =
          await client`INSERT INTO bug_reports (id,payload) VALUES (${reportId},${payload}::jsonb)
        ON CONFLICT DO NOTHING RETURNING id`;
        if (!inserted.length) {
          const [existing] =
            await client`SELECT payload = ${payload}::jsonb AS matches FROM bug_reports WHERE id=${reportId}`;
          if (!existing?.matches)
            return reply.code(409).send({ code: "REPORT_CONFLICT" });
        }
        return reply.code(201).send({ reportId });
      } catch {
        return reply.code(503).send({ code: "REPORT_UNAVAILABLE" });
      }
    },
  );
}
