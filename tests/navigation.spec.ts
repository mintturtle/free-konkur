import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
const base = "http://127.0.0.1:3000";
test("search history, pagination and selection survive visiting a question", async ({
  page,
}) => {
  await page.goto(base, { waitUntil: "networkidle" });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("بعدی").click();
  await expect(page.locator(".collapse")).toHaveText("سوال ۲۱");
  await expect(page).toHaveURL(base + "/?page=2");
  const search = page.getByLabel("جستجو", { exact: true });
  await search.fill("AVL");
  await search.press("Enter");
  await expect(page).toHaveURL(base + "/?q=AVL");
  await expect(page.locator(".collapse")).toHaveText("سوال ۶۱");
  await page.goBack();
  await expect(page.locator(".collapse")).toHaveText("سوال ۲۱");
  await page.goForward();
  await expect(page.locator(".collapse")).toHaveText("سوال ۶۱");
  await button("انتخاب گروهی").click();
  await button("انتخاب سوال ۶۱").click();
  await page.getByText("صفحه سوال", { exact: true }).click();
  await expect(page).toHaveURL(base + "/questions/ce-1405-61");
  await page.goBack({ waitUntil: "networkidle" });
  await expect(search).toHaveValue("AVL");
  await expect(button("انتخاب سوال ۶۱")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("direct question links, key, library, sharing and neighbors", async ({
  page,
  request,
}) => {
  const url = base + "/questions/ce-1405-61";
  await page.goto(url, { waitUntil: "networkidle" });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.locator("h1")).toContainText("درخت AVL");
  await expect(page.locator(".question li")).toHaveCount(4);
  await button("نمایش پاسخ").click();
  await expect(page.locator("footer")).toContainText("کلید نهایی");
  await button("نشان کردن").click();
  await expect(button("نشان کردن")).toHaveAttribute("aria-pressed", "true");
  await button("ذخیره در مجموعه").click();
  await page.getByLabel("نام مجموعه جدید").fill("مرور درخت");
  await button("ساخت مجموعه").click();
  await expect(page.getByText("سوال در مجموعه ذخیره شد.")).toBeVisible();
  await button("اشتراک‌گذاری").click();
  await expect(page.getByLabel("پیوند اشتراک")).toHaveValue(url);
  await button("بستن").click();
  await expect(page.getByText("JSON", { exact: true })).toHaveAttribute(
    "href",
    "/v1/questions/ce-1405-61",
  );
  await expect(page.locator(".related-link").first()).toBeVisible();
  await page.locator("[rel=next]").click();
  await expect(page).toHaveURL(base + "/questions/ce-1405-62");
  await page.locator("[rel=prev]").click();
  await expect(button("نشان کردن")).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect((await request.get(base + "/questions/missing")).status()).toBe(404);
});
test("repeated filters render on first load without JavaScript", async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(base + "/?number=61&number=62&year=1405");
  await expect(page.locator(".question-row")).toHaveCount(2);
  await expect(page.locator(".filter-chip")).toHaveCount(3);
  await page.close();
});

test("historical questions show the year, passage and literal currency", async ({
  page,
}) => {
  await page.goto(base + "/?year=1381&year=1404&number=1");
  const rows = page.locator(".question-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("۱۴۰۴");
  await expect(rows.last()).toContainText("۱۳۸۱");
  await rows.last().locator(".compact").click();
  await expect(rows.last().locator(".passage")).toContainText("Intel and IBM");
  await page.goto(base + "/questions/ce-1391-7");
  await expect(page.locator(".question").first()).toContainText("$1000");
});
