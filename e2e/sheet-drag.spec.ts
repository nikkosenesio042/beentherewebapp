import { expect, test, type Page } from "@playwright/test";

// Real touch events (through the browser's own input pipeline) on a phone-sized screen.
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: "no-preference" });

async function drag(page: Page, from: number, to: number, steps: number, stepMs: number) {
  const c = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", y: number) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 195, y }] });
  await send("touchStart", from);
  for (let i = 1; i <= steps; i++) {
    await page.waitForTimeout(stepMs);
    await send("touchMove", from + ((to - from) * i) / steps);
  }
  await send("touchEnd", to);
}

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
  await page.waitForTimeout(2200); // the entrance animation
}
const handleY = (page: Page, name: string) => page.getByRole("button", { name }).evaluate((el) => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2));

test("the cafe details open with one slow, ordinary drag", async ({ page }) => {
  await open(page, "/cafe/sanfo-coffee");
  const y = await handleY(page, "Expand details");
  await drag(page, y, y - 150, 20, 40); // 150px, slowly: no flick
  await expect(page.getByRole("button", { name: "Collapse details" })).toBeVisible();
});

test("the cafe list opens with one slow, ordinary drag", async ({ page }) => {
  await open(page, "/");
  const y = await handleY(page, "Expand cafe list");
  await drag(page, y, y - 150, 20, 40);
  await expect(page.getByRole("button", { name: "Collapse cafe list" })).toBeVisible();
});

test("pulling the collapsed details sheet down changes nothing: the reel buttons stay and the sheet stays put", async ({ page }) => {
  await open(page, "/cafe/sanfo-coffee");
  const y = await handleY(page, "Expand details");
  const before = await page.getByLabel("Cafe details").evaluate((el) => el.getBoundingClientRect().top);
  const c = await page.context().newCDPSession(page);
  await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y }] });
  for (let i = 1; i <= 10; i++) {
    await page.waitForTimeout(40);
    await c.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 195, y: y + i * 6 }] });
  }
  // still holding the finger down:
  expect(await page.getByLabel("Cafe details").evaluate((el) => el.getBoundingClientRect().top)).toBe(before);
  expect(await page.getByLabel("Cafe details").locator("[data-peek-end]").count()).toBe(1); // description still clipped to its one line
  await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByRole("button", { name: "Expand details" })).toBeVisible();
});
