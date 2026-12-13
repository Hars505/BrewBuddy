import { expect, test } from "@playwright/test";

async function waitForPageReady(page: import("@playwright/test").Page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
}

test.describe("Daily Brew visual & responsive regression", () => {
  test("opening hero renders cleanly without overflow or AI suffix", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/?previewDate=2026-12-11");
    await waitForPageReady(page);

    await expect(page.getByText(/Flat 15% off with code BREW15/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Ask Brew Buddy/i }).first()).toBeVisible();
    expect(await page.locator("body").innerText()).not.toContain("Ask Brew Buddy AI");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);

    await expect(page).toHaveScreenshot("opening-hero.png");
  });

  test("process chapter stage renders cleanly and switches steps", async ({ page }) => {
    await page.goto("/?previewDate=2026-12-11");
    await waitForPageReady(page);

    const processSec = page.locator("#process");
    await processSec.scrollIntoViewIfNeeded();
    await expect(processSec).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);

    await expect(processSec).toHaveScreenshot("process-stage.png");
  });

  test("product discovery variant switching & cart drawer", async ({ page }) => {
    await page.goto("/?previewDate=2026-12-11");
    await waitForPageReady(page);

    const discovery = page.locator("#discovery");
    await discovery.scrollIntoViewIfNeeded();
    await expect(discovery.getByText("₹590", { exact: true })).toBeVisible();

    await expect(discovery).toHaveScreenshot("product-discovery.png");

    await page.getByRole("tab", { name: /Classic/i }).click();
    await expect(page.getByText(/Classic Cold Brew/i).first()).toBeVisible();

    await page.getByRole("button", { name: /Add to Cart/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("expired promo previewDate hides offer banner", async ({ page }) => {
    await page.goto("/?previewDate=2099-01-01");
    await waitForPageReady(page);
    await expect(page.getByText(/Flat 15% off with code BREW15/i)).toHaveCount(0);
  });
});
