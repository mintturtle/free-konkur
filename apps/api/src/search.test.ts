import { expect, test } from "vitest";
import { normalize } from "./search";
import { buildApi } from "./app";
test("normalizes Persian and Arabic spelling and numerals", () => {
  expect(normalize("شبكه‌هاي ١۴۰۵")).toBe(normalize("شبکه های 1405"));
  expect(normalize("درخت AVL")).toBe(normalize("درخت avl"));
});
test("rejects invalid pages before querying the database", async () => {
  const api = buildApi();
  try {
    expect((await api.inject("/v1/questions?page=-1")).statusCode).toBe(400);
  } finally {
    await api.close();
  }
});
