import { score } from "../apps/web/app/exam-model";
import type { Question } from "../apps/questions";
import { test, expect, type Page } from "@playwright/test";
test.use({ channel: "chrome" });
test.setTimeout(90000);
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
test("full simulation pauses, restores and reviews answers", async ({
  page,
}) => {
  const click = (s: string) => button(page, s).click();
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
  await click("آزمون‌ها");
  await click("شروع آزمون");
  await expect(button(page, "کپی سوال و پاسخ")).toHaveCount(0);
  const range = page.getByLabel("بازه سوالات پاسخ‌برگ");
  await expect(page.locator(".sheet-buttons button")).toHaveCount(20);
  await range.selectOption("100");
  await click("سوال ۱۱۵");
  await expect(page.locator(".running h2").first()).toContainText("۱۱۵ از ۱۱۵");
  await range.selectOption("0");
  await click("سوال ۱");
  await page.locator(".exam-options button").first().click();
  await click("بعدی");
  await click("توقف آزمون");
  await expect(page.getByText("آزمون متوقف شد")).toBeVisible();
  await page.reload({ waitUntil: "networkidle" });
  await click("آزمون‌ها");
  await click("ادامه آزمون");
  await click("ادامه آزمون");
  await expect(page.locator(".running h2").first()).toContainText("۲ از ۱۱۵");
  await click("قبلی");
  await expect(page.locator(".exam-options button").first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await click("پایان آزمون");
  await click("ثبت نهایی");
  await expect(button(page, "کپی سوال و پاسخ")).toBeVisible();
  await expect(page.locator(".report").last()).toContainText("کلید پاسخ");
  await expect(
    page.locator(".exam-top").first().getByText("بازگشت به سوالات"),
  ).toBeVisible();
  await click("آزمون‌های من");
  await expect(page.locator(".attempt")).toContainText("مرور");
});
test("custom selection expires with saved score", async ({ page }) => {
  const click = (s: string) => button(page, s).click();
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
  await page.clock.install();
  await click("انتخاب گروهی");
  await click("انتخاب سوال ۳");
  await click("ساخت آزمون");
  await page.locator("#minutes").fill("1");
  await click("شروع آزمون");
  await expect(page.locator(".sheet-buttons button")).toHaveCount(1);
  await page.clock.fastForward(61000);
  await expect(page.locator(".report").first()).toContainText("۱ سفید");
});
test("practice score handles the exceptional keys and optional penalty", async ({
  request,
}) => {
  const r = await request.get(
    "http://127.0.0.1:3000/v1/questions?ids=ce-1405-1,ce-1405-33,ce-1405-65,ce-1405-86",
  );
  const items: Question[] = (await r.json()).items;
  expect(items).toHaveLength(4);
  const [first, positive, removed, multi] = items;
  const wrong = first.answer.correct.includes(1) ? 2 : 1;
  const answers = {
    [first.id]: wrong,
    [positive.id]: 2,
    [removed.id]: 1,
    [multi.id]: 3,
  };
  expect(score({ items, answers, penalty: true })).toEqual({
    right: 1,
    wrong: 1,
    excluded: 1,
    removed: 1,
    blank: 0,
    percent: 33.3,
  });
  expect(score({ items, answers, penalty: false }).percent).toBe(50);
  expect(
    score({
      items,
      answers: { [positive.id]: 1, [multi.id]: 2 },
      penalty: true,
    }).percent,
  ).toBe(66.7);
});
test("bookmark collection starts an untimed exam without changing the saved set", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
  await page.getByLabel("نشان کردن").click();
  await page.getByRole("button", { name: /نشان‌شده‌ها.*۱/ }).click();
  const click = (s: string) => button(page, s).click();
  await click("ساخت آزمون");
  await click("شروع آزمون");
  await expect(page.getByText("زمان آزاد", { exact: true })).toBeVisible();
  await page.locator(".exam-options button").first().click();
  await click("پاک کردن پاسخ");
  await expect(page.locator(".exam-options [aria-pressed=true]")).toHaveCount(
    0,
  );
  await click("توقف آزمون");
  await click("بازگشت به سوالات");
  await expect(page.locator(".question-row")).toHaveCount(1);
});

test("1404 full exam loads its own diagrams and accepts all official alternatives", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
  await button(page, "آزمون‌ها").click();
  await page.getByLabel("سال آزمون", { exact: true }).selectOption("1404");
  await button(page, "شروع آزمون").click();
  await expect(page.locator(".running")).toContainText("One theory holds");
  const range = page.getByLabel("بازه سوالات پاسخ‌برگ");
  await range.selectOption("80");
  await button(page, "سوال ۹۵").click();
  await expect(page.locator(".diagram")).toHaveAttribute(
    "src",
    "/figures/ce-1404-95.svg",
  );
  await button(page, "سوال ۹۷").click();
  await page.locator(".exam-options button").nth(2).click();
  await button(page, "پایان آزمون").click();
  await button(page, "ثبت نهایی").click();
  await expect(page.locator(".report").first()).toContainText("۱ درست");
  await expect(page.locator(".report").last()).toContainText("گزینه ۱ یا ۳");
});

test("1401 uses its original question count and time limit", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
  await button(page, "آزمون‌ها").click();
  await page.getByLabel("سال آزمون", { exact: true }).selectOption("1401");
  await expect(page.locator(".exam-grid")).toContainText("۱۲۰ سوال");
  await expect(page.locator(".exam-grid")).toContainText("۲۴۰ دقیقه");
  await button(page, "شروع آزمون").click();
  await page.getByLabel("بازه سوالات پاسخ‌برگ").selectOption("100");
  await button(page, "سوال ۱۲۰").click();
  await expect(page.locator(".exam-options button")).toHaveCount(4);
});
