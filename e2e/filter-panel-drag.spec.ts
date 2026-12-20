import { expect, test, type Page } from "@playwright/test";

// Real touch events on a phone-sized screen, like the cafe list drawer's drag tests.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "no-preference" });

async function drag(page: Page, x: number, from: number, to: number, steps: number, stepMs: number) {
  const c = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", y: number) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await send("touchStart", from);
  for (let i = 1; i <= steps; i++) {
    await page.waitForTimeout(stepMs);
    await send("touchMove", from + ((to - from) * i) / steps);
  }
  await send("touchEnd", to);
}

async function openPanel(page: Page) {
  await page.goto("/");
  await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
  await page.waitForTimeout(2200);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Filters" });
  await expect(panel).toBeVisible();
  await page.waitForTimeout(600); // the panel's own entrance
  return panel;
}
const top = (panel: ReturnType<Page["getByRole"]>) => panel.evaluate((el) => Math.round(el.getBoundingClientRect().top));

test("there is no X button: the handle at the top is how you close it", async ({ page }) => {
  const panel = await openPanel(page);
  await expect(panel.getByRole("button", { name: "Close filters" })).toHaveCount(1);
  expect(await panel.locator("svg.tabler-icon-x").count()).toBe(0);
});

test("one slow, ordinary pull down on the handle closes the panel", async ({ page }) => {
  const panel = await openPanel(page);
  const y = await top(panel);
  await drag(page, 195, y + 12, y + 12 + 150, 20, 40); // 150px, slowly: no flick
  await expect(panel).toBeHidden();
  await expect(page.getByRole("button", { name: "Filters", exact: true })).toBeVisible();
});

test("a quick flick down closes it too", async ({ page }) => {
  const panel = await openPanel(page);
  const y = await top(panel);
  await drag(page, 195, y + 12, y + 12 + 70, 4, 10);
  await expect(panel).toBeHidden();
});

test("a small pull springs back and keeps the panel open (and the choices)", async ({ page }) => {
  const panel = await openPanel(page);
  await panel.getByRole("button", { name: "Quiet" }).click();
  const y = await top(panel);
  await drag(page, 195, y + 12, y + 12 + 40, 10, 40);
  await page.waitForTimeout(500);
  await expect(panel).toBeVisible();
  expect(await top(panel)).toBe(y);
  await expect(panel.getByRole("button", { name: "Quiet" })).toHaveAttribute("aria-pressed", "true");
});

test("the panel follows the finger while it is held", async ({ page }) => {
  const panel = await openPanel(page);
  const y = await top(panel);
  const c = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", yy: number) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 195, y: yy }] });
  await send("touchStart", y + 12);
  for (let i = 1; i <= 6; i++) { await page.waitForTimeout(30); await send("touchMove", y + 12 + i * 10); }
  expect(await top(panel)).toBeGreaterThan(y + 40);
  await send("touchEnd", y + 12 + 60);
});

test("pulling down inside the list scrolls it first, and only closes from the top", async ({ page }) => {
  const panel = await openPanel(page);
  const scroller = panel.locator("[data-filter-scroll]");
  await scroller.evaluate((el) => { el.scrollTop = 200; });
  const y = await top(panel);
  await drag(page, 100, y + 300, y + 460, 12, 30); // a downward pull in the middle of a scrolled list
  await page.waitForTimeout(400);
  await expect(panel).toBeVisible();
});

test("the price handles can still be dragged without closing the panel", async ({ page }) => {
  const panel = await openPanel(page);
  const thumb = (await panel.getByLabel("Maximum price per person").boundingBox())!;
  const c = await page.context().newCDPSession(page);
  const x = thumb.x + thumb.width - 12, yy = thumb.y + thumb.height / 2;
  const send = (type: "touchStart" | "touchMove" | "touchEnd", px: number, py: number) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: px, y: py }] });
  await send("touchStart", x, yy);
  for (let i = 1; i <= 8; i++) { await page.waitForTimeout(30); await send("touchMove", x - i * 12, yy + i * 14); } // mostly sideways, drifting down
  await send("touchEnd", x - 96, yy + 112);
  await page.waitForTimeout(500);
  await expect(panel).toBeVisible();
});

test("Escape, a tap on the dark backdrop and a tap on the handle still close it", async ({ page }) => {
  let panel = await openPanel(page);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  panel = await openPanel(page).catch(async () => { await page.getByRole("button", { name: "Filters", exact: true }).click(); return page.getByRole("dialog", { name: "Filters" }); });
  await page.waitForTimeout(500);
  await page.touchscreen.tap(195, 40); // the dark area above the panel
  await expect(panel).toBeHidden();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.waitForTimeout(500);
  await page.getByRole("dialog", { name: "Filters" }).getByRole("button", { name: "Close filters" }).click();
  await expect(page.getByRole("dialog", { name: "Filters" })).toBeHidden();
});
