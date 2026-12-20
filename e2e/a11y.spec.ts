import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Ruling: white text on the brand orange #FF6000 measures 3.03:1 (AA wants 4.5:1 for 16px text). That pairing is the
// owners' approved brand design, so it is left as is and reported to them; every other element must pass.
const BRAND_ORANGE_BUTTONS = ".bg-orange-500";

const PAGES = ["/", "/cafe/sanfo-coffee", "/privacy", "/admin/login"];

for (const [name, viewport] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1280, height: 800 }]] as const) {
  test.describe(`accessibility on ${name}`, () => {
    test.use({ viewport });
    for (const path of PAGES) {
      test(`${path} has no serious or critical violations`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const { violations } = await new AxeBuilder({ page }).exclude(BRAND_ORANGE_BUTTONS).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
      });
    }
  });
}

test.describe("keyboard and touch", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a comment can be written and posted with the keyboard alone", async ({ page }) => {
    await page.goto("/cafe/sanfo-coffee");
    await page.getByRole("button", { name: "Expand details" }).click();
    const field = page.getByRole("textbox", { name: "Add a comment" });
    await field.focus();
    await page.keyboard.type("Lovely place");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // Tab until the Skip button has focus, then activate it.
    for (let i = 0; i < 6; i++) {
      if (await dialog.getByRole("button", { name: "Skip" }).evaluate((el) => el === document.activeElement)) break;
      await page.keyboard.press("Tab");
    }
    await page.keyboard.press("Enter");
    await expect(page.getByText(/comment received/i)).toBeVisible();
  });

  // WCAG 2.2 AA (2.5.8) asks for 24px; the main tap targets get a 44px hit area without changing how they look.
  // Ruling: the city chips sit in a horizontally scrolling row (which clips extra hit area), so they stay at 28px.
  test("every tappable control is at least 24px, and the send and reel buttons have 44px hit areas", async ({ page }) => {
    await page.goto("/cafe/sanfo-coffee");
    await page.getByRole("button", { name: "Expand details" }).click();
    await page.getByRole("textbox", { name: "Add a comment" }).fill("hello"); // the send button is disabled while empty
    const sizes = await page.evaluate(() => {
      const out: { name: string; w: number; h: number; hit: { w: number; h: number } }[] = [];
      for (const el of Array.from(document.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), [tabindex='0']"))) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (el.matches("p a")) continue; // links inside a sentence are exempt
        const after = getComputedStyle(el, "::after");
        const hit = after.content !== "none" && after.position === "absolute" ? { w: parseFloat(after.width), h: parseFloat(after.height) } : { w: r.width, h: r.height };
        out.push({ name: el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 24) ?? "", w: r.width, h: r.height, hit });
      }
      return out;
    });
    expect(sizes.filter((s) => s.w < 24 || s.h < 24).map((s) => `${s.name} ${Math.round(s.w)}x${Math.round(s.h)}`)).toEqual([]);
    for (const name of ["Send comment", "Watch it on Tiktok", "Watch it on Instagram"]) {
      const s = sizes.find((x) => x.name === name);
      expect(s, name).toBeDefined();
      expect(Math.max(s!.hit.w, s!.w), name).toBeGreaterThanOrEqual(44);
      expect(Math.max(s!.hit.h, s!.h), name).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe("accessibility of the filters (open and applied)", () => {
  const scan = async (page: import("@playwright/test").Page) => {
    const { violations } = await new AxeBuilder({ page }).exclude(BRAND_ORANGE_BUTTONS).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    return violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  };

  test("phone: the filter panel, with choices made and the Clear Filters button", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    await page.getByRole("button", { name: "Filters", exact: true }).click();
    const panel = page.getByRole("dialog", { name: "Filters" });
    await panel.getByRole("button", { name: "Free Wi-Fi" }).click();
    await panel.getByRole("button", { name: "GCash" }).click();
    await page.waitForTimeout(600);
    expect(await scan(page)).toEqual([]);
    await panel.getByRole("button", { name: /Apply Filters/ }).click();
    await page.getByRole("button", { name: "Expand cafe list" }).click();
    await page.waitForTimeout(800);
    expect(await scan(page)).toEqual([]);
  });

  test("desktop: every chip's card open, with choices applied", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    await page.waitForTimeout(1200);
    for (const n of ["Price range", "Work", "Open", "Comfort", "Good for", "Food", "Payment"]) {
      await page.getByRole("button", { name: new RegExp(`^${n}(,.*)?$`) }).click();
      if (n === "Work") await page.getByRole("group", { name: "Work" }).getByRole("button", { name: "Quiet" }).click();
      expect(await scan(page), n).toEqual([]);
    }
  });
});

test.describe("keyboard use of the filters", () => {
  test("web chips: Enter opens a card, Tab reaches its choices, Space picks one, Escape closes", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    const work = page.getByRole("button", { name: "Work", exact: true });
    await work.focus();
    await page.keyboard.press("Enter");
    const card = page.getByRole("group", { name: "Work" });
    await expect(card).toBeVisible();
    await expect(card.getByRole("button", { name: "Free Wi-Fi" })).toBeFocused(); // focus moves into the card by itself
    await page.keyboard.press("Space");
    await expect(card.getByRole("button", { name: "Free Wi-Fi" })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(card).toBeHidden();
    await expect(page.getByRole("button", { name: /^Work(,.*)?$/ })).toBeFocused(); // and Escape gives it back to the chip
  });

  test("phone panel: focus starts inside, Tab stays inside, Escape closes and focus returns to the Filters button", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    const opener = page.getByRole("button", { name: "Filters", exact: true });
    await opener.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("dialog", { name: "Filters" });
    await expect(panel).toBeVisible();
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      expect(await panel.evaluate((el) => el.contains(document.activeElement)), `tab ${i}`).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(opener).toBeFocused();
  });
});
