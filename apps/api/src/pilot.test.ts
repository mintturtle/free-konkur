import { examCatalog } from "../../exam-catalog";
import { initializeCollections } from "./collections";
import { afterAll, describe, expect, test } from "vitest";
import { buildApi } from "./app";
import { client } from "./db";
describe.runIf(process.env.TEST_PILOT)("seeded question database", () => {
  const api = buildApi();
  afterAll(async () => {
    await api.close();
    await client.end();
  });
  test("filters Persian and Latin queries, year, subject and IDs together", async () => {
    const query = new URLSearchParams({
      q: "avl",
      subject: "ساختمان داده",
      year: "1405",
      ids: "ce-1405-61,ce-1405-62",
    });
    const { items } = (await api.inject("/v1/questions?" + query)).json();
    expect(items.map((q: { id: string }) => q.id)).toEqual(["ce-1405-61"]);
    expect(items[0].answer.status).toBe("final");
  });
  test("normalizes Arabic variants and handles an empty saved collection", async () => {
    const r = await api.inject(
      "/v1/questions?q=" + encodeURIComponent("شبكه هاي"),
    );
    expect(
      r.json().items.some((q: { number: number }) => q.number === 108),
    ).toBe(true);
    expect((await api.inject("/v1/questions?ids=")).json().total).toBe(0);
  });
  test("limits matches by field, combines filters and preserves an explicit order", async () => {
    const search = async (params: Record<string, string>) => {
      const response = await api.inject(
        "/v1/questions?" + new URLSearchParams(params),
      );
      expect(response.statusCode).toBe(200);
      return response
        .json()
        .items.map((item: { number: number }) => item.number);
    };
    expect(
      await search({ field: "options", q: "interpreted", number: "1" }),
    ).toEqual([]);
    expect(
      await search({ field: "options", q: "direction", number: "1" }),
    ).toEqual([1]);
    expect(
      await search({
        field: "topic",
        q: "cache",
        topic: "حافظه نهان",
        year: "1405",
      }),
    ).toEqual([88]);
    expect(await search({ field: "tags", q: "تحليل سرشکن" })).toEqual([61]);
    expect(await search({ field: "text", q: "Sedol" })).toContain(11);
    expect(await search({ ids: "ce-1405-62,ce-1405-61", q: "درخت" })).toEqual([
      62, 61,
    ]);
    expect((await search({ q: "درخت" }))[0]).toBe(61);
    expect((await api.inject("/v1/questions?field=unknown")).statusCode).toBe(
      400,
    );
  });
  test("repeated filters match any value within a field and intersect across fields", async () => {
    const params = new URLSearchParams(
      "year=1404&year=1405&field=topic&field=options&number=61&number=62&number=63",
    );
    for (const subject of ["ساختمان داده", "طراحی الگوریتم"])
      params.append("subject", subject);
    for (const topic of ["درخت AVL", "گراف"]) params.append("topic", topic);
    const numbers = async () =>
      (await api.inject("/v1/questions?" + params))
        .json()
        .items.map((q: { number: number }) => q.number);
    expect(await numbers()).toEqual([61, 62]);
    params.set("q", "AVL");
    expect(await numbers()).toEqual([61]);
    params.set("q", "Prim");
    expect(await numbers()).toEqual([62]);
  });
  test("keeps historical questions and shared passages distinct by year", async () => {
    const response = await api.inject(
      "/v1/questions?year=1381&year=1404&year=1405&number=1",
    );
    const { items } = response.json();
    expect(items.map((q: { id: string }) => q.id)).toEqual([
      "ce-1405-1",
      "ce-1404-1",
      "ce-1381-1",
    ]);
    expect(items[2].passage).toContain("Intel and IBM");
    expect(items[2].answer.correct).toEqual([4]);
    expect(items[1].passage).toBeUndefined();
  });

  test("historical keys retain preliminary status and removed cloze items", async () => {
    const { items } = (
      await api.inject(
        "/v1/questions?ids=ce-1391-11,ce-1388-13,ce-1403-25,ce-1395-8",
      )
    ).json();
    expect(items[0].answer).toEqual({ status: "preliminary", correct: [3] });
    expect(items[0].passage).toContain("Appian Way");
    expect(items[1].answer).toEqual({
      status: "final",
      scoring: "removed",
      correct: [],
    });
    expect(items[1].passage).toContain("(13)");
    expect(items[2].answer).toEqual({ status: "final", correct: [2] });
    expect(items[2].passage).toContain("ERA");
    // The correction notice below the 1395 answer table supersedes its entry.
    expect(items[3].answer).toEqual({
      status: "final",
      scoring: "removed",
      correct: [],
    });
  });

  test("looks up stable question IDs", async () => {
    expect((await api.inject("/v1/questions/ce-1405-62")).json().number).toBe(
      62,
    );
    expect((await api.inject("/v1/questions/missing")).statusCode).toBe(404);
  });

  test.each(examCatalog)(
    "loads every question in the $year simulation in order",
    async ({ year, count }) => {
      const ids = Array.from(
        { length: count },
        (_, i) => `ce-${year}-${i + 1}`,
      );
      const { items } = (
        await api.inject("/v1/questions?ids=" + ids.join(","))
      ).json();
      expect(items.map((q: { id: string }) => q.id)).toEqual(ids);
    },
  );

  test("1404 has complete numbered coverage and preserves multi-answer keys", async () => {
    const ids = Array.from({ length: 115 }, (_, i) => "ce-1404-" + (i + 1));
    const { items } = (
      await api.inject("/v1/questions?ids=" + ids.join(","))
    ).json();
    expect(items.map((q: { id: string }) => q.id)).toEqual(ids);
    expect(items.filter((q: { passage?: string }) => q.passage)).toHaveLength(
      18,
    );
    expect(
      items
        .filter(
          (q: { answer: { correct: number[] } }) => q.answer.correct.length > 1,
        )
        .map((q: { number: number; answer: { correct: number[] } }) => [
          q.number,
          q.answer.correct,
        ]),
    ).toEqual([
      [97, [1, 3]],
      [98, [2, 4]],
      [112, [2, 3, 4]],
    ]);
  });

  test("all six pages preserve exam order and scoring exceptions", async () => {
    const items = [];
    for (let page = 1; page <= 6; page++) {
      const result = (
        await api.inject("/v1/questions?year=1405&page=" + page)
      ).json();
      expect(result.total).toBe(115);
      items.push(...result.items);
    }
    expect(items.map((q) => q.number)).toEqual(
      Array.from({ length: 115 }, (_, i) => i + 1),
    );
    expect(items.every((q) => q.answer.status === "final")).toBe(true);
    expect(
      items.filter((q) => q.answer.scoring === "removed").map((q) => q.number),
    ).toEqual([65, 82, 102, 105]);
    expect(items[32].answer).toMatchObject({
      scoring: "positive-only",
      correct: [1],
    });
    expect(items[85].answer.correct).toEqual([2, 3]);
    expect(items.filter((q) => q.passage)).toHaveLength(18);
  });
  test("search includes shared context and code", async () => {
    for (const [term, n] of [
      ["Sedol", 11],
      ["compare_and_swap", 100],
    ] as const) {
      const { items } = (await api.inject("/v1/questions?q=" + term)).json();
      expect(items.some((q: { number: number }) => q.number === n)).toBe(true);
    }
  });

  test("snapshot IDs preserve order and reject unknown or repeated records", async () => {
    await initializeCollections();
    const ids = ["ce-1405-80", "ce-1405-1"];
    const save = (ids: string[]) =>
      api.inject({ method: "POST", url: "/v1/collections", payload: { ids } });
    for (const invalid of [[], ["missing"], [ids[0], ids[0]]])
      expect((await save(invalid)).statusCode).toBe(400);
    const response = await save(ids);
    expect(response.statusCode).toBe(201);
    const url = "/v1/collections/" + response.json().id;
    expect((await api.inject(url)).json().ids).toEqual(ids);
    expect(
      (await api.inject({ method: "PUT", url, payload: { ids: [] } }))
        .statusCode,
    ).toBe(404);
    expect(
      (await api.inject("/v1/questions?ids=" + ids.join(",")))
        .json()
        .items.map((q: { id: string }) => q.id),
    ).toEqual(ids);
  });
});
