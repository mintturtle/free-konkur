import { test, expect } from "@playwright/test";

test.use({
  channel: "chrome",
  permissions: ["clipboard-read", "clipboard-write"],
});

test("copy includes the answer even when collapsed and preserves question context", async ({
  page,
}) => {
  const base = "http://127.0.0.1:3000";
  async function copy(path: string) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "کپی سوال و پاسخ" }).click();
    await expect(page.getByRole("button", { name: "کپی شد" })).toBeVisible();
    return page.evaluate(() => navigator.clipboard.readText());
  }

  expect(await copy("/?year=1405&number=1")).toBe(
    "سوال ۱ (۱۴۰۵)\n\nHis words should be understood in ………… in order to be correctly interpreted.\n\n۱) direction\n۲) context\n۳) expert\n۴) interest\n\nپاسخ نهایی: گزینه ۲",
  );
  expect(await copy("/questions/ce-1381-1")).toContain(
    "Intel and IBM both laid claim",
  );
  expect(await copy("/questions/ce-1404-84")).toContain(
    "ADD R1, R2, R3\nSUB R4, R1, R2",
  );
  const diagram = await copy("/questions/ce-1405-91");
  expect(diagram).toContain("دو NMOS سری");
  expect(diagram).toContain("۴) $V_{DD}$");
  expect(await copy("/questions/ce-1405-86")).toContain("گزینه ۲ یا ۳");
  expect(await copy("/questions/ce-1405-65")).toContain("پاسخ نهایی: حذف شده");
  expect(await copy("/questions/ce-1405-33")).toContain(
    "گزینه ۱ (با تأثیر مثبت)",
  );
});
