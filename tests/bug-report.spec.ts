import { test, expect } from "@playwright/test";
test.use({
  channel: "chrome",
  viewport: { width: 360, height: 740 },
  colorScheme: "dark",
});
test("report keeps the draft and screenshots until acknowledged", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  await page.goto(process.env.TEST_BASE_URL ?? "http://localhost:3000", {
    waitUntil: "networkidle",
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const open = button("گزارش اشکال");
  await open.click();
  const dialog = page.getByRole("dialog");
  const text = dialog.getByRole("textbox");
  const send = button("ارسال");
  await expect(send).toBeDisabled();
  await text.fill("آزمایش گزارش");
  await dialog
    .locator("input[type=file]")
    .setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
        "base64",
      ),
    });
  await expect(dialog.getByRole("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await open.click();
  await expect(text).toHaveValue("آزمایش گزارش");
  await expect(dialog.getByRole("img")).toBeVisible();
  expect(
    await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  await context.setOffline(true);
  await expect(send).toBeDisabled();
  await context.setOffline(false);
  const ids: string[] = [];
  await page.route("**/v1/bug-reports", async (route) => {
    const body = route.request().postDataJSON();
    ids.push(body.reportId);
    await route.fulfill({
      status: ids.length === 1 ? 503 : 201,
      json: { reportId: body.reportId },
    });
  });
  await send.click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await send.click();
  await expect(page.getByText(/گزارش شما دریافت شد/)).toBeVisible();
  expect(ids).toEqual([expect.any(String), ids[0]]);
  await open.click();
  await expect(text).toHaveValue("");
  await expect(dialog.getByRole("img")).toHaveCount(0);
});
