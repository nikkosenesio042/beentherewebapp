import { expect, test, type Page } from "@playwright/test";

const ready = async (page: Page) => {
  await page.goto("/");
  await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
};
const cardCount = (page: Page) => page.locator("[data-reveal-card]").count();

test.describe("filters on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("the panel filters the list, and Clear Filters is shown and never cropped", async ({ page }) => {
    await ready(page);
    const all = await cardCount(page);
    await expect(page.getByRole("button", { name: "Filters", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Price range" })).toBeHidden(); // web chips are not on the phone
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Filters" });
    await panel.getByRole("button", { name: "Open 24 hours" }).click();
    await expect(panel.getByRole("status")).toContainText("1 cafe matches");
    await panel.getByRole("button", { name: /Apply Filters/ }).click();
    expect(await cardCount(page)).toBe(1);
    await page.getByRole("button", { name: "Expand cafe list" }).click(); // the button sits at the bottom of the open sheet
    const clear = page.getByRole("button", { name: "Clear Filters (1)" });
    await expect(clear).toBeVisible();
    await page.waitForTimeout(600);
    const box = (await clear.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
    await clear.click();
    expect(await cardCount(page)).toBe(all);
  });

  test("Clear Filters and Apply Filters stay fully on screen on a very short phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 520 });
    await ready(page);
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Filters" });
    for (const name of ["Clear Filters", "Apply Filters"]) {
      const b = (await panel.getByRole("button", { name }).boundingBox())!;
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y + b.height).toBeLessThanOrEqual(520);
    }
    // the choices scroll on their own; the footer does not move
    await panel.locator("[data-filter-scroll]").evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    const b = (await panel.getByRole("button", { name: "Apply Filters" }).boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(520);
    await expect(panel.getByRole("button", { name: "Good for" }).or(panel.getByRole("region", { name: "Good for" }))).toBeVisible();
  });

  test("a price range slider handle can be dragged", async ({ page }) => {
    await ready(page);
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Filters" });
    const max = panel.getByLabel("Maximum price per person");
    await max.focus();
    for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowLeft");
    await expect(panel.getByText(/₱ 150\.00 - ₱ 600\.00/)).toBeVisible();
    await expect(panel.getByRole("button", { name: /Apply Filters \(1\)/ })).toBeVisible();
  });
});

test.describe("filters on the web", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the five chips sit on the map, right of the sidebar, and a pick applies at once", async ({ page }) => {
    await ready(page);
    const all = await cardCount(page);
    await expect(page.getByRole("button", { name: "Filters", exact: true })).toBeHidden();
    for (const n of ["Price range", "Work", "Open", "Comfort", "Good for", "Food", "Payment"]) await expect(page.getByRole("button", { name: n, exact: true })).toBeVisible();
    const sidebar = (await page.locator("[data-sheet]").first().boundingBox())!;
    const chip = (await page.getByRole("button", { name: "Work", exact: true }).boundingBox())!;
    expect(chip.x).toBeGreaterThanOrEqual(sidebar.x + sidebar.width);
    await page.getByRole("button", { name: "Work", exact: true }).click();
    await page.getByRole("group", { name: "Work" }).getByRole("button", { name: "Quiet" }).click();
    await expect.poll(() => cardCount(page)).toBeLessThan(all);
    await page.mouse.click(700, 600);
    await expect(page.getByRole("group", { name: "Work" })).toBeHidden();
  });
});

test.describe("filters on the web: cards stay on screen", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test("every chip's card fits inside the window, and the chips keep clear of the map's own controls", async ({ page }) => {
    await ready(page);
    for (const n of ["Price range", "Work", "Open", "Comfort", "Good for", "Food", "Payment"]) {
      const chip = page.getByRole("button", { name: n, exact: true });
      await chip.click();
      const card = (await page.getByRole("group", { name: n === "Price range" ? "Price range" : n }).last().boundingBox())!;
      expect(card.x, n).toBeGreaterThanOrEqual(0);
      expect(card.x + card.width, n).toBeLessThanOrEqual(1280);
      const c = (await chip.boundingBox())!;
      expect(c.x + c.width, n).toBeLessThanOrEqual(1280 - 160);
      await chip.click();
    }
  });
});
