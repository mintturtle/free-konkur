import { randomUUID } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import { buildApi } from "./app";
import { initializeBugReports } from "./bug-reports";
import { client } from "./db";
const api = buildApi();
afterAll(async () => {
  await api.close();
  await client.end();
});
const payload = {
  reportId: randomUUID(),
  description: " test ",
  browser: "unknown",
  screen: "bank",
};
const post = (changes: object = {}) =>
  api.inject({
    url: "/v1/bug-reports",
    method: "POST",
    payload: { ...payload, ...changes },
  });
test("rejects empty reports and invalid images", async () => {
  expect((await post({ description: "  " })).statusCode).toBe(400);
  expect(
    (await post({ screenshots: [{ contentType: "image/png", data: "YWJj" }] }))
      .statusCode,
  ).toBe(400);
  expect((await post({ screenshots: [{}, {}, {}, {}] })).statusCode).toBe(413);
});
test.runIf(process.env.TEST_PILOT)(
  "commits once for matching retries and rejects changes",
  async () => {
    const app = buildApi();
    await initializeBugReports(app);
    const send = (description: string) =>
      app.inject({
        method: "POST",
        url: "/v1/bug-reports",
        payload: {
          ...payload,
          description,
          screenshots: [{ contentType: "image/jpeg", data: "/9j/2Q==" }],
        },
      });
    try {
      expect((await send(" test ")).statusCode).toBe(201);
      expect((await send("test")).json()).toEqual({
        reportId: payload.reportId,
      });
      expect((await send("changed")).statusCode).toBe(409);
      const rows =
        await client`SELECT payload FROM bug_reports WHERE id=${payload.reportId}`;
      expect(rows).toHaveLength(1);
      expect(rows[0].payload.description).toBe("test");
    } finally {
      await client`DELETE FROM bug_reports WHERE id=${payload.reportId}`;
      await app.close();
    }
  },
);
