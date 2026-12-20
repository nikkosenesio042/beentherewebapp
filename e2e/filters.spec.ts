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

const NAMES = ["Price range", "Work", "Open", "Comfort", "Good for", "Food", "Payment"];
// How far the fades reach in from each end of the chip row (px), set continuously from the scroll position.
const fades = (page: Page) => page.locator("[data-chip-scroll]").evaluate((el) => ({ left: parseFloat(el.style.getPropertyValue("--fl")), right: parseFloat(el.style.getPropertyValue("--fr")) }));
const rowBox = (page: Page) => page.locator("[data-chip-scroll]").boundingBox();
const left = (page: Page) => page.getByRole("button", { name: "Scroll filters left" });
const right = (page: Page) => page.getByRole("button", { name: "Scroll filters right" });

test.describe("filters on the web: a tight screen scrolls the chips sideways, like Google Maps", () => {
  test("wide screen: one row, no arrows", async ({ page }) => {
    await page.setViewportSize({ width: 1700, height: 800 });
    await ready(page);
    await expect(left(page)).toBeHidden();
    await expect(right(page)).toBeHidden();
    expect(await fades(page)).toEqual({ left: 0, right: 0 }); // nothing is cut off, so nothing fades
  });

  test("tight screen: still one row, with a right arrow that scrolls, then a left arrow", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await ready(page);
    const ys = new Set<number>();
    for (const n of NAMES) ys.add(Math.round((await page.getByRole("button", { name: n, exact: true }).boundingBox())!.y));
    expect(ys.size, "all chips on one row").toBe(1);
    await expect(left(page)).toBeHidden();
    await expect(right(page)).toBeVisible();
    const start = (await rowBox(page))!;
    expect(await fades(page)).toEqual({ left: 0, right: 48 }); // fades out on the right only
    // The arrows line up with the chips: same vertical centre, same height.
    const mid = async (loc: ReturnType<Page["locator"]>) => { const b = (await loc.boundingBox())!; return { c: b.y + b.height / 2, h: b.height }; };
    const chipBox = await mid(page.getByRole("button", { name: "Work", exact: true }));
    const rightBox = await mid(right(page));
    expect(rightBox.c).toBeCloseTo(chipBox.c, 0);
    expect(rightBox.h).toBeCloseTo(chipBox.h, 0);
    await right(page).click();
    await expect(left(page)).toBeVisible();
    await page.locator("[data-chip-scroll]").evaluate((el) => { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; }); // halfway: cut off on both sides
    await expect.poll(() => fades(page)).toEqual({ left: 48, right: 48 });
    expect((await mid(left(page))).c).toBeCloseTo(chipBox.c, 0);
    await page.locator("[data-chip-scroll]").evaluate((el) => { el.scrollLeft = 10; }); // just started: the fade grows with the scroll, it does not pop in
    await expect.poll(() => fades(page)).toEqual({ left: 10, right: 48 });
    await page.locator("[data-chip-scroll]").evaluate((el) => { el.scrollLeft = el.scrollWidth; }); // all the way to the end
    await expect(right(page)).toBeHidden(); // reached the end
    await expect.poll(() => fades(page)).toEqual({ left: 48, right: 0 });
    // The row never changes size when an arrow appears or disappears, so the chips never jump sideways.
    const end = (await rowBox(page))!;
    expect(end.x).toBeCloseTo(start.x, 0);
    expect(end.width).toBeCloseTo(start.width, 0);
    await left(page).click();
    await expect(right(page)).toBeVisible();
  });

  test("every chip's card fits inside the window, even the ones scrolled in from the side", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await ready(page);
    for (const n of NAMES) {
      const chip = page.getByRole("button", { name: n, exact: true });
      await chip.click();
      const card = (await page.getByRole("group", { name: n }).last().boundingBox())!;
      expect(card.x, n).toBeGreaterThanOrEqual(0);
      expect(card.x + card.width, n).toBeLessThanOrEqual(1100);
      const c = (await chip.boundingBox())!;
      expect(c.x, n).toBeGreaterThanOrEqual(488 - 1);
      expect(c.x + c.width, n).toBeLessThanOrEqual(1100);
      await expect(page.getByRole("group", { name: n })).toBeVisible();
      await chip.click();
    }
  });

  test("picking a tag in a card that was scrolled into view applies it", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await ready(page);
    const all = await cardCount(page);
    await page.getByRole("button", { name: "Payment", exact: true }).click();
    await page.getByRole("group", { name: "Payment" }).getByRole("button", { name: "Maya" }).click();
    await expect.poll(() => cardCount(page)).toBeLessThan(all);
  });

  test("with filters applied (wider chips and a Clear all), ONE click on the right arrow reaches the end", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await ready(page);
    for (const [group, tag] of [["Work", "Quiet"], ["Work", "Free Wi-Fi"], ["Open", "Open late"], ["Open", "Open 24 hours"]]) {
      await page.getByRole("button", { name: new RegExp(`^${group}(,.*)?$`) }).click();
      await page.getByRole("group", { name: group }).getByRole("button", { name: tag }).click();
      await page.keyboard.press("Escape");
    }
    await expect(page.getByRole("button", { name: "Clear all" })).toBeVisible();
    await right(page).click();
    await expect(right(page)).toBeHidden(); // the end of the row (Clear all) is in view after one click
    const clear = (await page.getByRole("button", { name: "Clear all" }).boundingBox())!;
    expect(clear.x + clear.width).toBeLessThanOrEqual(1100);
    // and the same going back: one click on the left arrow returns to the start
    await left(page).click();
    await expect(left(page)).toBeHidden();
  });

  test("an arrow click does not rely on the browser's own smooth scrolling (Safari stalls it), and still reaches the end in one click", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await ready(page);
    await page.evaluate(() => {
      // The browser's programmatic scrolling does nothing at all.
      Element.prototype.scrollBy = () => {};
      Element.prototype.scrollTo = () => {};
    });
    await right(page).click();
    await expect(right(page)).toBeHidden(); // still the end of the row, after ONE click
    await left(page).click();
    await expect(left(page)).toBeHidden(); // and one click back to the start
  });

  test.describe("with motion on", () => {
    test.use({ reducedMotion: "no-preference" });
    test("the arrow glides: many small steps, never backwards, no single big jump, ending exactly at the end", async ({ page }) => {
      await page.setViewportSize({ width: 1100, height: 800 });
      await ready(page);
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        const el = document.querySelector("[data-chip-scroll]")!;
        const w = window as unknown as { __xs: number[] };
        w.__xs = [];
        const tick = () => { w.__xs.push(el.scrollLeft); requestAnimationFrame(tick); };
        tick();
      });
      await right(page).click();
      await page.waitForTimeout(900);
      const xs = await page.evaluate(() => (window as unknown as { __xs: number[] }).__xs);
      const room = await page.locator("[data-chip-scroll]").evaluate((el) => el.scrollWidth - el.clientWidth);
      const moving = xs.filter((x, i) => i === 0 || x !== xs[i - 1]);
      expect(moving.length, "more than a couple of frames of motion").toBeGreaterThan(6);
      for (let i = 1; i < xs.length; i++) expect(xs[i]).toBeGreaterThanOrEqual(xs[i - 1] - 0.01); // never backwards
      let biggest = 0;
      for (let i = 1; i < xs.length; i++) biggest = Math.max(biggest, xs[i] - xs[i - 1]);
      expect(biggest, "largest single-frame step").toBeLessThan(room * 0.35);
      expect(xs[xs.length - 1]).toBeCloseTo(room, 0);
    });
  });
});

test.describe("filter animations", () => {
  test.describe("with motion on", () => {
    test.use({ reducedMotion: "no-preference" });

    test("web: the chip row eases in like the top nav (same motion, a beat later)", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/");
      await page.waitForSelector("[data-filter-chips]", { state: "attached", timeout: 15000 });
      const chips = await page.locator("[data-filter-chips]").evaluate((el) => { const s = getComputedStyle(el); return { name: s.animationName, delay: s.animationDelay, duration: s.animationDuration }; });
      const nav = await page.locator(".animate-nav-in").first().evaluate((el) => { const s = getComputedStyle(el); return { name: s.animationName, duration: s.animationDuration }; });
      expect(chips.name).toBe("nav-in");
      expect(chips.duration).toBe(nav.duration);
      expect(parseFloat(chips.delay)).toBeGreaterThan(0);
      await expect.poll(() => page.locator("[data-filter-chips]").evaluate((el) => getComputedStyle(el).opacity), { timeout: 5000 }).toBe("1");
    });

    test.describe("phone", () => {
      test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
      test("the filter panel eases up over a fading backdrop, and ends fully shown and usable", async ({ page }) => {
        await ready(page);
        await page.getByRole("button", { name: "Filters", exact: true }).click();
        const panel = page.getByRole("dialog", { name: "Filters" });
        const motion = () => Promise.all([
          panel.evaluate((el) => getComputedStyle(el).animationName),
          panel.evaluate((el) => getComputedStyle(el.parentElement!).animationName),
        ]);
        expect(await motion()).toEqual(["panel-in", "fade-in"]);
        await expect.poll(() => panel.evaluate((el) => getComputedStyle(el).transform), { timeout: 3000 }).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
        await panel.getByRole("button", { name: "Quiet" }).click();
        await expect(panel.getByRole("button", { name: /Apply Filters \(1\)/ })).toBeVisible();
      });
    });
  });

  test("with reduced motion nothing animates", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForSelector("[data-filter-chips]", { state: "attached", timeout: 15000 });
    expect(await page.locator("[data-filter-chips]").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    expect(await page.getByRole("dialog", { name: "Filters" }).evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });

test.describe("price slider look (phone panel)", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("round white handles with an orange stroke, a thick orange bar, and the amount centred", async ({ page }) => {
    await ready(page);
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Filters" });
    await page.waitForTimeout(600);
    // (Chromium does not report slider-handle styles through getComputedStyle, so read the stylesheet rule itself.)
    const thumb = await page.evaluate(() => {
      for (const sheet of Array.from(document.styleSheets)) for (const rule of Array.from(sheet.cssRules)) {
        const r = rule as CSSStyleRule;
        if (r.selectorText === ".range-dual::-webkit-slider-thumb") return { bg: r.style.backgroundColor, border: r.style.getPropertyValue("border"), radius: r.style.borderTopLeftRadius, w: r.style.width, h: r.style.height };
      }
      return null;
    });
    expect(thumb).not.toBeNull();
    expect(thumb!.bg).toBe("rgb(255, 255, 255)");
    expect(thumb!.border).toMatch(/^3px solid (rgb\(255, 96, 0\)|var\(--color-orange-500\))$/);
    expect(parseFloat(thumb!.radius)).toBeGreaterThan(100); // a full circle
    expect(thumb!.w).toBe(thumb!.h);
    const bar = await panel.locator("[data-price-fill]").evaluate((el) => { const s = getComputedStyle(el); return { h: s.height, bg: s.backgroundColor, r: s.borderTopLeftRadius }; });
    expect(bar.h).toBe("8px");
    expect(bar.bg).toBe("rgb(255, 96, 0)");
    // the amount sits in the middle of the card
    const amount = (await panel.getByText(/₱ 150\.00 - ₱ 4,000\.00\+/).boundingBox())!;
    const card = (await panel.getByRole("region", { name: "Price range per person" }).boundingBox())!;
    expect(amount.x + amount.width / 2).toBeCloseTo(card.x + card.width / 2, 0);
  });
});

  test.describe("filter chips on the web while a cafe is open", () => {
    test.use({ viewport: { width: 1280, height: 800 }, hasTouch: false });
    test("step aside under the cafe details and come back when it closes", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/cafe/sanfo-coffee");
      await expect(page.getByRole("button", { name: /^Work/ })).toBeHidden();
      await page.goto("/");
      await page.waitForTimeout(1200);
      await expect(page.getByRole("button", { name: /^Work/ })).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
});
