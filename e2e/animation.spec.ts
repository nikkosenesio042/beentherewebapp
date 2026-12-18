import { expect, test } from "@playwright/test";

const names = (page: import("@playwright/test").Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => getComputedStyle(el).animationName);

test.describe("opening a cafe animates in", () => {
  test.use({ reducedMotion: "no-preference" });

  test("desktop: the backdrop fades, the name bar drops in and the card rises, then it settles exactly in place", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/cafe/sanfo-coffee");
    expect(await names(page, '[aria-label="Cafe details"] >> xpath=ancestor::div[contains(@class,"fixed")][1]')).toBe("fade-in");
    expect(await names(page, 'main[aria-label="Sanfo Coffee"]')).toBe("drawer-in");
    expect(await names(page, '[aria-label="Back"] >> xpath=..')).toBe("nav-in");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 }); // they play once the splash has gone
    await page.waitForTimeout(1500);
    const box = await page.getByRole("main", { name: "Sanfo Coffee" }).boundingBox();
    expect(Math.abs(box!.x + box!.width / 2 - 640)).toBeLessThan(2); // centred once settled
  });

  test("opening a cafe from the list plays the same entrance straight away (the site is already revealed)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    await page.getByRole("link", { name: /Sanfo Coffee/ }).first().click();
    await page.waitForSelector('main[aria-label="Sanfo Coffee"]');
    const running = await page.evaluate(() => new Promise<string[]>((resolve) => {
      const look = () => {
        const n = document.getAnimations().filter((a) => a.playState === "running").map((a) => (a as CSSAnimation).animationName);
        if (n.includes("drawer-in") && n.includes("nav-in")) resolve(n); else requestAnimationFrame(look);
      };
      look();
    }));
    expect(running).toEqual(expect.arrayContaining(["drawer-in", "nav-in"]));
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
    expect(await names(page, '[aria-label="Cafe details"]')).toBe("sheet-in");
    expect(await names(page, '[aria-label="Back"] >> xpath=..')).toBe("nav-in");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 }); // they play once the splash has gone
    await page.waitForTimeout(1700);
    const y1 = (await page.locator('[aria-label="Cafe details"]').boundingBox())!.y;
    await page.waitForTimeout(300);
    const y2 = (await page.locator('[aria-label="Cafe details"]').boundingBox())!.y;
    expect(y2).toBe(y1); // settled, not still moving
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && ["fade-in", "drawer-in", "sheet-in", "nav-in"].includes((a as CSSAnimation).animationName)).length)).toBe(0);
    expect(y2).toBeGreaterThan(page.viewportSize()!.height / 2); // resting low on the screen as a collapsed sheet
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("no animation is played", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/cafe/sanfo-coffee");
    expect(await names(page, 'main[aria-label="Sanfo Coffee"]')).toBe("none");
    expect(await names(page, '[aria-label="Back"] >> xpath=..')).toBe("none");
  });
});

test.describe("arriving at the site", () => {
  test.use({ reducedMotion: "no-preference" });

  test("desktop: the nav and drawer ease in and settle exactly in place", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    // they start once the splash has had its moment and the map is on screen (a moment after load), all together
    await expect.poll(() => names(page, "nav[aria-label=Main] >> xpath=.."), { timeout: 15000 }).toBe("nav-in");
    expect(await names(page, "[data-sheet]")).toBe("drawer-in");
    await page.waitForTimeout(2000);
    const nav = (await page.locator("nav[aria-label=Main]").boundingBox())!;
    expect(nav.y).toBe(16); // its normal top padding
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => (a as CSSAnimation).animationName).filter((n) => ["nav-in", "drawer-in", "sheet-in", "pin-in"].includes(n)).length)).toBe(0);
  });

  test("phone: the sheet rises, settles low, and still opens afterwards", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect.poll(() => names(page, "[data-sheet]"), { timeout: 15000 }).toBe("sheet-in");
    await page.waitForTimeout(2100);
    const closed = (await page.locator("[data-sheet]").boundingBox())!.y;
    expect(closed).toBeGreaterThan(844 / 2);
    await page.getByRole("button", { name: "Expand cafe list" }).click();
    await page.waitForTimeout(700);
    expect((await page.locator("[data-sheet]").boundingBox())!.y).toBeLessThan(closed - 200);
  });

  test("the nav, drawer and pins all start in the same moment, never one after another", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    // The three overlap for under a second, so watch every frame rather than sampling now and then.
    const starts = await page.evaluate(
      () =>
        new Promise<number[]>((resolve, reject) => {
          const deadline = performance.now() + 15000;
          const look = () => {
            const found = ["nav-in", "drawer-in", "pin-in"].map((n) => document.getAnimations().find((a) => (a as CSSAnimation).animationName === n));
            if (found.every(Boolean)) return resolve(found.map((a) => a!.startTime as number));
            if (performance.now() > deadline) return reject(new Error("the nav, drawer and pins never animated together"));
            requestAnimationFrame(look);
          };
          look();
        }),
    );
    expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(120);
  });

  test("the splash covers the page, writes the logo, then eases out as everything arrives", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const splash = page.locator("[data-splash]");
    await expect(splash).toBeVisible();
    expect(await page.locator(".splash-write").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("splash-write");
    expect(await splash.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(3, 97, 71)");
    expect(await splash.evaluate((el) => getComputedStyle(el).position)).toBe("absolute"); // fixed would tint Safari's toolbars green
    await expect(page.locator("nav[aria-label=Main]")).toBeHidden(); // nothing shows through while it plays
    await page.waitForSelector("[data-splash].splash-out", { state: "attached", timeout: 15000 }); // the fade is brief: watch for it, do not sample
    expect(await splash.evaluate((el) => getComputedStyle(el).animationName)).toBe("splash-out");
    await expect(splash).toHaveCount(0, { timeout: 4000 });
    await expect(page.locator("nav[aria-label=Main]")).toBeVisible();
  });

  test("the placeholder map's pins ease in", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect.poll(() => names(page, "[data-map] button"), { timeout: 15000 }).toBe("pin-in");
  });
});

test.describe("arriving with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("nothing moves in", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    for (const sel of ["nav[aria-label=Main] >> xpath=..", "[data-sheet]", "[data-map] button"]) expect(await names(page, sel)).toBe("none");
  });
});
