import { expect, test } from "@playwright/test";

const names = (page: import("@playwright/test").Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => getComputedStyle(el).animationName);

test.describe("opening a cafe animates in", () => {
  test.use({ reducedMotion: "no-preference" });

  test("desktop: the backdrop fades and the card pops up, then settles exactly in place", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/cafe/sanfo-coffee");
    expect(await names(page, '[aria-label="Cafe details"] >> xpath=ancestor::div[contains(@class,"fixed")][1]')).toBe("fade-in");
    expect(await names(page, '[data-reel-chips="desktop"] >> xpath=ancestor::main/..')).toBe("pop-in");
    await page.waitForTimeout(600);
    const box = await page.getByRole("main", { name: "Sanfo Coffee" }).boundingBox();
    expect(Math.abs(box!.x + box!.width / 2 - 640)).toBeLessThan(2); // centred once settled
  });

  test("a card press gives a gentle scale while held", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const card = page.getByRole("link", { name: /Sanfo Coffee/ }).first();
    const box = await card.boundingBox();
    await page.mouse.move(box!.x + 20, box!.y + 20);
    await page.mouse.down();
    await page.waitForTimeout(250);
    expect(await card.evaluate((el) => getComputedStyle(el).scale)).not.toBe("none");
    await page.mouse.up();
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "no-preference" });
  test("the details sheet rises in and ends at its collapsed place", async ({ page }) => {
    await page.goto("/cafe/sanfo-coffee");
    expect(await names(page, '[aria-label="Cafe details"]')).toBe("sheet-rise");
    await page.waitForTimeout(700);
    const y1 = (await page.locator('[aria-label="Cafe details"]').boundingBox())!.y;
    await page.waitForTimeout(300);
    const y2 = (await page.locator('[aria-label="Cafe details"]').boundingBox())!.y;
    expect(y2).toBe(y1); // settled, not still moving
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && ["fade-in", "pop-in", "sheet-rise"].includes((a as CSSAnimation).animationName)).length)).toBe(0);
    expect(y2).toBeGreaterThan(page.viewportSize()!.height / 2); // resting low on the screen as a collapsed sheet
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("no animation is played", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/cafe/sanfo-coffee");
    expect(await names(page, '[data-reel-chips="desktop"] >> xpath=ancestor::main/..')).toBe("none");
  });
});
