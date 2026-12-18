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

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 520 }, reducedMotion: "no-preference" });
  test("collapsing the drawer and opening it again keeps the place in the list", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    await page.getByRole("button", { name: "Expand cafe list" }).click();
    const list = page.locator("[data-sheet-scroll]");
    await expect.poll(() => list.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(100);
    await list.evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    const before = await list.evaluate((el) => el.scrollTop);
    await page.getByRole("button", { name: "Collapse cafe list" }).click();
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0); // hidden cards: the browser reset it
    // The one card still showing is the one at the bottom of the list, where the visitor stopped, not the newest.
    const names = await page.locator("[data-reveal-card]:visible h2").allTextContents();
    const all = await page.locator("[data-reveal-card] h2").allTextContents();
    expect(names).toEqual([all.at(-1)]);
    await page.getByRole("button", { name: "Expand cafe list" }).click();
    // (a card still easing in sits 16px low, which adds that much scroll room, so allow for it)
    await expect.poll(() => list.evaluate((el, b) => Math.abs(el.scrollTop - b), before), { timeout: 5000 }).toBeLessThanOrEqual(16);
    expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
  });
});
