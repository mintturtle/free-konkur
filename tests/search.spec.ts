import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
test("filters and aliases preserve selection across searches", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const field = (name: string) => page.getByLabel(name, { exact: true });
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/v1/questions")
      requests.push(request.url());
  });
  await expect(page.locator("aside")).not.toContainText("مرور درس‌ها");
  await button("فیلترها").click();
  await field("سال آزمون").fill("1405");
  await page.getByRole("menuitemcheckbox", { name: "۱۴۰۵" }).click();
  await field("جستجو در").fill("مبح");
  await page.getByRole("menuitemcheckbox", { name: "مبحث" }).click();
  await field("جستجو").fill("cache");
  expect(requests).toHaveLength(0);
  await field("جستجو").press("Enter");
  await expect(page.locator(".collapse")).toHaveText("سوال ۸۸");
  await button("انتخاب گروهی").click();
  await button("انتخاب سوال ۸۸").click();
  await field("جستجو").fill("");
  await field("شماره سوال").fill("۶۱");
  await page.getByRole("menuitemcheckbox", { name: "۶۱", exact: true }).click();
  await field("درس").fill("ساختمان");
  await page
    .getByRole("menuitemcheckbox", { name: "ساختمان داده", exact: true })
    .click();
  await field("مبحث").fill("avl");
  await expect(
    page.getByRole("menuitemcheckbox", { name: "گراف", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("menuitemcheckbox", { name: "درخت AVL", exact: true })
    .click();
  await expect(page.locator(".collapse")).toHaveText("سوال ۸۸");
  expect(requests).toHaveLength(1);
  await button("اعمال و جستجو").click();
  await expect(page.locator(".collapse")).toHaveText("سوال ۶۱");
  expect(new URL(requests[1]).searchParams.get("subject")).toBe("ساختمان داده");
  expect(new URL(requests[1]).searchParams.get("topic")).toBe("درخت AVL");
  await button("فیلترها").click();
  await expect(page.locator(".filter-summary")).toContainText("درخت AVL");
  await button("پاک کردن فیلترها").click();
  await expect(page.locator(".collapse")).toHaveText("سوال ۶۱");
  expect(requests).toHaveLength(2);
  await button("اعمال و جستجو").click();
  await expect(page.locator(".question-row")).toHaveCount(20);
  await expect(page.locator(".pick-head")).toContainText("۱ سوال انتخاب شد");
  await page.setViewportSize({ width: 390, height: 844 });
  await button("فیلترها").click();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("long filter lists stay aligned under their inputs in RTL", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "فیلترها", exact: true }).click();
  for (const [width, height] of [
    [1075, 918],
    [1366, 768],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of ["مبحث", "درس"]) {
      const field = page.getByLabel(name, { exact: true });
      await field.click();
      const list = page.getByRole("menu");
      await expect(list).toBeVisible();
      await expect
        .poll(async () => {
          const input = await field.boundingBox();
          const box = await list.boundingBox();
          if (!box || !input) return false;
          return (
            box.height <= 250 &&
            Math.abs(box.x + box.width - input.x - input.width) < 12 &&
            Math.abs(box.y - input.y - input.height) < 8
          );
        })
        .toBe(true);
      await page.keyboard.press("Escape");
      await expect(list).toBeHidden();
    }
  }
});

test("typing a second choice keeps the first and applies OR per field", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "فیلترها", exact: true }).click();
  const add = async (label: string, text: string, option: string) => {
    const input = page.getByLabel(label, { exact: true });
    await input.click();
    await input.pressSequentially(text, { delay: 40 });
    await expect(input).toHaveValue(text);
    await page
      .getByRole("menuitemcheckbox", { name: option, exact: true })
      .click();
    await expect(input).toHaveValue("");
  };
  await add("درس", "ساخت", "ساختمان داده");
  await add("درس", "طراحی", "طراحی الگوریتم");
  await add("مبحث", "avl", "درخت AVL");
  await add("مبحث", "گرا", "گراف");
  await add("شماره سوال", "61", "۶۱");
  await add("شماره سوال", "۶۲", "۶۲");
  await add("جستجو در", "متن", "متن سوال");
  await add("جستجو در", "گزینه", "گزینه‌ها");
  await expect(page.locator(".filter-chip")).toHaveCount(8);
  await expect(page.locator(".question-row")).toHaveCount(20);
  await page.getByRole("button", { name: "اعمال و جستجو" }).click();
  await expect(page.locator(".question-row")).toHaveCount(2);
  await page.getByRole("button", { name: "حذف مبحث گراف" }).click();
  await page.getByRole("button", { name: "اعمال و جستجو" }).click();
  await expect(page.locator(".question-row")).toHaveCount(1);
  await expect(page.locator(".collapse")).toHaveText("سوال ۶۱");
});

test("year filter stays open for consecutive selections", async ({ page }) => {
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "فیلترها", exact: true }).click();
  const year = page.getByLabel("سال آزمون", { exact: true });
  await year.fill("1405");
  await page.getByRole("menuitemcheckbox", { name: "۱۴۰۵" }).click();
  await page.getByRole("menuitemcheckbox", { name: "۱۴۰۴" }).click();
  await expect(year).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".filter-chip")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(year).toHaveAttribute("aria-expanded", "false");
});
