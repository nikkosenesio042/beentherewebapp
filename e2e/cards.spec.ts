import { expect, test } from "@playwright/test";

test.describe("cafe cards on the web", () => {
  test.use({ reducedMotion: "no-preference" });

  test("hovering a card outlines it in orange 500; it is transparent otherwise", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    const card = page.getByRole("link", { name: /Sanfo Coffee/ }).first();
    const colour = () => card.evaluate((el) => getComputedStyle(el).outlineColor);
    await page.mouse.move(5, 5);
    await expect.poll(colour).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    await card.hover();
    await expect.poll(colour, { timeout: 5000 }).toBe("rgb(255, 96, 0)");
    expect(await card.evaluate((el) => getComputedStyle(el).outlineWidth)).toBe("2px");
  });

  test("cards below the fold start hidden and ease in when scrolled to; cards on screen ease in with the page", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 420 }); // short, so the list must scroll
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    const cards = page.locator("[data-reveal-card]");
    expect(await cards.count()).toBeGreaterThan(3);
    await expect(cards.first()).toHaveAttribute("data-reveal", "intro");
    await expect.poll(() => cards.first().evaluate((el) => getComputedStyle(el).opacity), { timeout: 5000 }).toBe("1");
    const last = cards.last();
    await expect(last).toHaveAttribute("data-reveal", "hidden");
    expect(await last.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
    await page.locator("[data-sheet-scroll]").evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    await expect(last).toHaveAttribute("data-reveal", "shown");
    await expect.poll(() => last.evaluate((el) => getComputedStyle(el).opacity), { timeout: 5000 }).toBe("1");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("every card is simply there", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 420 });
    await page.goto("/");
    const cards = page.locator("[data-reveal-card]");
    for (let i = 0; i < (await cards.count()); i++) await expect(cards.nth(i)).not.toHaveAttribute("data-reveal", /.*/);
  });
});
