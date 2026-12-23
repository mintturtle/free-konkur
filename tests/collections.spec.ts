import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.use({ channel: "chrome" });
test("ordered cross-page collection, downloads and independent shared copy", async ({
  page,
  browser,
}) => {
  await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const pick = (n: string) =>
    page.getByLabel("انتخاب سوال " + n, { exact: true }).click();
  await button("انتخاب گروهی").click();
  await pick("۳");
  await expect(page.locator(".variant-c .selection")).toBeVisible();
  await expect(page.locator(".selection .tray")).toHaveCount(0);
  await pick("۱");
  await button("بعدی").click();
  await pick("۲۴");
  await button("ذخیره در مجموعه").click();
  await page.getByLabel("نام مجموعه جدید").fill("مرور فردا");
  await button("ساخت مجموعه").click();
  await expect(page.locator(".question-row")).toHaveCount(3);
  await expect(page.locator(".collapse")).toContainText("۳");
  await button("اشتراک‌گذاری").click();
  await button("ساخت پیوند").click();
  const url = await page.getByLabel("پیوند اشتراک").inputValue();
  await button("بستن").click();
  for (const format of ["JSON", "CSV", "Excel"]) {
    await button("خروجی").click();
    const wait = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: format }).click();
    const data = await readFile(await (await wait).path());
    if (format === "JSON")
      expect(
        JSON.parse(data.toString()).map((q: { number: number }) => q.number),
      ).toEqual([3, 1, 24]);
    if (format === "CSV") expect(data.toString()).toContain("ce-1405-24");
    if (format === "Excel")
      expect(data.subarray(0, 2).toString()).toEqual("PK");
  }
  await button("انتخاب گروهی").click();
  await pick("۱");
  await button("حذف از مجموعه").click();
  await expect(page.locator(".question-row")).toHaveCount(2);
  await page.reload({ waitUntil: "networkidle" });
  await page.getByText("مرور فردا", { exact: false }).first().click();
  await expect(page.locator(".question-row")).toHaveCount(2);
  const visitor = await browser.newPage();
  await visitor.goto(url, { waitUntil: "networkidle" });
  await expect(visitor.locator(".question-row")).toHaveCount(3);
  await expect(visitor.locator("h1")).toHaveText("مجموعه اشتراکی");
  await expect(visitor.locator(".collapse")).toContainText("۳");
  await visitor.emulateMedia({ media: "print" });
  await expect(visitor.locator(".paper article")).toHaveCount(3);
  await visitor.close();
});
test("upgrades the original bookmark store", async ({ page }) => {
  await page.goto("http://127.0.0.1:3000/v1/questions/ce-1405-1");
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("freekonkur", 10);
        request.onupgradeneeded = () =>
          request.result
            .createObjectStore("bookmarks", { keyPath: "id" })
            .add({ id: "ce-1405-61" });
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          request.result.close();
          resolve();
        };
      }),
  );
  await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
  await page.getByText("نشان‌شده‌ها", { exact: false }).first().click();
  await expect(page.locator(".collapse")).toContainText("۶۱");
});

for (const design of ["a", "b", "c"]) {
  test(
    "explicit selection and existing collection in layout " + design,
    async ({ page }) => {
      await page.goto("http://127.0.0.1:3000/?design=" + design, {
        waitUntil: "networkidle",
      });
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const outputs = page.getByRole("button", {
        name: /^(خروجی|اشتراک‌گذاری|چاپ)$/,
      });
      await expect(outputs).toHaveCount(0);
      await expect(page.locator(".pick")).toHaveCount(0);
      await button("انتخاب گروهی").click();
      await expect(button("خروجی")).toBeDisabled();
      await expect(button("اشتراک‌گذاری")).toBeDisabled();
      await button("انتخاب سوال ۳").click();
      await button("انتخاب سوال ۱").click();
      await button("خروجی").click();
      const downloading = page.waitForEvent("download");
      await page.getByRole("menuitem", { name: "JSON" }).click();
      const json = await readFile(await (await downloading).path(), "utf8");
      expect(JSON.parse(json).map((q: { number: number }) => q.number)).toEqual(
        [3, 1],
      );
      await button("اشتراک‌گذاری").click();
      await button("ساخت پیوند").click();
      const url = new URL(await page.getByLabel("پیوند اشتراک").inputValue());
      const snapshot = await page.request.get(
        new URL("/v1/collections/" + url.searchParams.get("share"), url).href,
      );
      expect((await snapshot.json()).ids).toEqual(["ce-1405-3", "ce-1405-1"]);
      await button("بستن").click();
      await expect(button("انتخاب سوال ۱")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await button("لغو").click();
      await button("انتخاب گروهی").click();
      await expect(button("ذخیره در مجموعه")).toBeDisabled();
      await button("انتخاب سوال ۳").click();
      await button("ذخیره در مجموعه").click();
      await button("مجموعه‌های من").click();
      await button("افزودن به مجموعه").click();
      await expect(outputs).toHaveCount(3);
      await expect(page.locator(".question-row")).toHaveCount(1);
      await expect(page.locator(".collapse")).toContainText("۳");
    },
  );
}
