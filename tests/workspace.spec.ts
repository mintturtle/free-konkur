import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
test("RTL search, bookmarks, print and responsive themes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const search = page.getByLabel("جستجو", { exact: true });
  await search.fill("avl");
  await search.press("Enter");
  await expect(page.locator(".collapse")).toContainText("۶۱");
  await page.getByText("نمایش پاسخ").click();
  await expect(page.getByText("کلید نهایی · گزینه ۳")).toBeVisible();
  await page.getByLabel("نشان کردن").click();
  await expect(page.getByLabel("نشان کردن")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.getByText("نشان‌شده‌ها", { exact: false }).first().click();
  await expect(page.locator(".collapse")).toContainText("۶۱");
  await page.getByRole("button", { name: "چاپ", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".paper article:visible")).toHaveCount(1);
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.emulateMedia({ media: "screen", colorScheme: "dark" });
  await page.getByText("انصراف").click();
  await page.getByText("بانک سوالات", { exact: true }).click();
  await page.getByText("نمای کامل").click();
  await expect(page.locator("main header")).toHaveCount(20);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});

test("shared passages, scoring exceptions, math and schematics", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
  const search = page.getByLabel("جستجو", { exact: true });
  const find = async (n: number) => {
    await search.fill("ce-1405-" + n);
    await search.press("Enter");
    await expect(page.locator(".collapse")).toHaveText(
      "سوال " + n.toLocaleString("fa-IR"),
    );
  };
  await find(11);
  await expect(page.locator("main .passage")).toContainText("Lee Sedol");
  for (const [n, answer] of [
    [33, "با تأثیر مثبت"],
    [65, "حذف شده"],
    [86, "۲ یا ۳"],
  ] as const) {
    await find(n);
    await page.getByText("نمایش پاسخ").click();
    await expect(page.locator("footer")).toContainText(answer);
  }
  await find(95);
  await expect(page.locator("main .katex").first()).toBeVisible();
  await expect(page.locator("main img.diagram")).toHaveJSProperty("complete", true);
  expect(
    await page
      .locator("main img.diagram")
      .evaluate((el: HTMLImageElement) => el.naturalWidth),
  ).toBeGreaterThan(0);
});
