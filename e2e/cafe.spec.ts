import { expect, test } from "@playwright/test";

// Next.js (Cache Components) answers 404 for these, except that the very first request after a deploy can stream
// the not-found page with status 200. In that case it injects <meta name="robots" content="noindex">, so search
// engines never list it. Either way nothing about the cafe is shown.
async function expectNotFound(page: import("@playwright/test").Page, path: string) {
  const res = await page.goto(path);
  const noindex = await page.locator('meta[name="robots"][content*="noindex"]').count();
  expect(res?.status() === 404 || noindex > 0, `status ${res?.status()}, noindex tags ${noindex}`).toBe(true);
}

test("an unknown cafe link shows not-found and stays out of search engines", async ({ page }) => {
  await expectNotFound(page, "/cafe/does-not-exist");
  await expect(page.getByRole("main", { name: /./ })).toHaveCount(0);
});

test("a draft cafe is not found even though its link is guessable", async ({ page }) => {
  await expectNotFound(page, "/cafe/draft-cafe-hidden");
  await expect(page.getByText("Draft Cafe (hidden)")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("shows the cafe, expands the drawer, and posts a comment through to the confirmation", async ({ page }) => {
    let posted: unknown;
    await page.route("**/api/comments", async (route) => {
      posted = route.request().postDataJSON();
      await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ status: "pending" }) });
    });

    await page.goto("/cafe/sanfo-coffee");
    await expect(page.getByRole("main", { name: "Sanfo Coffee" })).toBeVisible();
    await expect(page.locator("[data-expandable]").getByText("Still in their soft opening")).toBeHidden();

    await page.getByRole("button", { name: "Expand details" }).click();
    await expect(page.locator("[data-expandable]").getByText("Still in their soft opening")).toBeVisible();
    await expect(page.getByText("Anonymous1")).toBeVisible();
    await expect(page.getByText("Spammer")).toHaveCount(0); // pending comments never show

    await page.getByRole("textbox", { name: "Add a comment" }).fill("Can't wait to visit!");
    await page.getByRole("button", { name: "Send comment" }).click();
    await page.getByRole("textbox", { name: "Nickname" }).fill("Zoë");
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByRole("dialog", { name: "Comment Received!" })).toBeVisible();
    expect(posted).toEqual({ cafeId: "cafe-sanfo-coffee", nickname: "Zoë", body: "Can't wait to visit!", turnstileToken: "" });
  });

  test("a visitor can skip the nickname and is posted as Anonymous", async ({ page }) => {
    let posted: { nickname?: string } = {};
    await page.route("**/api/comments", async (route) => {
      posted = route.request().postDataJSON();
      await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ status: "pending" }) });
    });
    await page.goto("/cafe/sanfo-coffee");
    await page.getByRole("button", { name: "Expand details" }).click();
    await page.getByRole("textbox", { name: "Add a comment" }).fill("Skipping my name");
    await page.getByRole("button", { name: "Send comment" }).click();
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("dialog", { name: "Comment Received!" })).toBeVisible();
    expect(posted.nickname).toBe("Anonymous");
  });

  test("two reel chips sit just above the sheet, easy to read, and open the reels in new tabs", async ({ page }) => {
    await page.goto("/cafe/sanfo-coffee");
    const tt = page.getByRole("link", { name: "Watch it on Tiktok" }).filter({ visible: true });
    const ig = page.getByRole("link", { name: "Watch it on Instagram" }).filter({ visible: true });
    await expect(tt).toHaveCount(1);
    const [a, b, sheet] = await Promise.all([tt.boundingBox(), ig.boundingBox(), page.getByRole("region", { name: "Cafe details" }).boundingBox()]);
    // One centred row, 8px apart, inside the 16px page margins, 16px above the sheet.
    expect((a!.x + b!.x + b!.width) / 2).toBeCloseTo(195, 0);
    expect(a!.x).toBeGreaterThanOrEqual(16);
    expect(b!.x + b!.width).toBeLessThanOrEqual(390 - 16 + 0.5);
    expect(b!.x - (a!.x + a!.width)).toBeCloseTo(8, 0);
    expect(Math.abs(a!.y - b!.y)).toBeLessThan(1);
    expect(sheet!.y - (a!.y + a!.height)).toBeCloseTo(16, 0);
    // Body-size (14px) text in a 32px-high chip, nothing cut off.
    expect(a!.height).toBeCloseTo(32, 0);
    await expect(tt).toHaveCSS("font-size", "14px");
    for (const chip of [tt, ig]) expect(await chip.locator("span.truncate").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(tt).toHaveAttribute("target", "_blank");
    // They fade away when the sheet opens, so they never crowd the top buttons.
    await page.getByRole("button", { name: "Expand details" }).click();
    await expect(tt.locator("xpath=..")).toHaveCSS("opacity", "0");
    await expect(tt.locator("xpath=..")).toHaveCSS("pointer-events", "none");
  });

  test("on a narrow phone (360px) both chips still fit side by side without cutting the text", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/cafe/sanfo-coffee");
    const tt = page.getByRole("link", { name: "Watch it on Tiktok" }).filter({ visible: true });
    const ig = page.getByRole("link", { name: "Watch it on Instagram" }).filter({ visible: true });
    const [a, b] = await Promise.all([tt.boundingBox(), ig.boundingBox()]);
    expect(Math.abs(a!.y - b!.y)).toBeLessThan(2); // one row
    // The pair is centred on the screen.
    expect((a!.x + b!.x + b!.width) / 2).toBeCloseTo(180, 0);
    for (const chip of [tt, ig]) {
      await expect(chip).toHaveCSS("font-size", "14px");
      expect(await chip.locator("span.truncate").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
  });

  test("a cafe without reel links shows no chips", async ({ page }) => {
    await page.goto("/cafe/foam-coffee");
    await expect(page.getByRole("link", { name: /Watch it on/ })).toHaveCount(0);
  });
});

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("shows the photo and the details side by side with the comments visible", async ({ page }) => {
    await page.goto("/cafe/sanfo-coffee");
    const photo = page.getByAltText("Sanfo Coffee photo 1 of 5");
    await expect(photo).toBeVisible();
    await expect(page.locator("[data-expandable]").getByText("Still in their soft opening")).toBeVisible();
    await expect(page.getByText("Anonymous1")).toBeVisible();
    await expect(page.getByRole("button", { name: "Expand details" })).toBeHidden();
    // The privacy note sits at the very bottom of the panel and must not be clipped.
    await expect(page.getByRole("link", { name: "Privacy Policy" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByText("32 Mayon St, Mandaluyong").first()).toBeInViewport({ ratio: 1 });
    const photoBox = await photo.boundingBox();
    const textBox = await page.locator("[data-expandable]").getByText("Still in their soft opening").boundingBox();
    expect(photoBox!.x + photoBox!.width).toBeLessThanOrEqual(textBox!.x + 1);
  });

  test("the reel chips are centred at the bottom of the photo", async ({ page }) => {
    await page.goto("/cafe/sanfo-coffee");
    const tt = page.getByRole("link", { name: "Watch it on Tiktok" }).filter({ visible: true });
    const ig = page.getByRole("link", { name: "Watch it on Instagram" }).filter({ visible: true });
    await expect(tt).toHaveCount(1);
    const [a, b, photo] = await Promise.all([tt.boundingBox(), ig.boundingBox(), page.getByRole("group", { name: "Sanfo Coffee photos" }).boundingBox()]);
    const groupCentre = (a!.x + b!.x + b!.width) / 2;
    expect(Math.abs(groupCentre - (photo!.x + photo!.width / 2))).toBeLessThan(2);
    expect(photo!.y + photo!.height - Math.max(a!.y + a!.height, b!.y + b!.height)).toBeCloseTo(16, 0);
    expect(b!.x - (a!.x + a!.width)).toBeCloseTo(8, 0);
    expect(a!.x).toBeGreaterThanOrEqual(photo!.x);
    expect(b!.x + b!.width).toBeLessThanOrEqual(photo!.x + photo!.width);
  });

  for (const [w, h] of [[1000, 700], [800, 1100], [1280, 800]]) {
    test(`the reel chips stay side by side in one centred row at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/cafe/sanfo-coffee");
      const tt = page.getByRole("link", { name: "Watch it on Tiktok" }).filter({ visible: true });
      const ig = page.getByRole("link", { name: "Watch it on Instagram" }).filter({ visible: true });
      const [a, b, photo] = await Promise.all([tt.boundingBox(), ig.boundingBox(), page.getByRole("group", { name: "Sanfo Coffee photos" }).boundingBox()]);
      expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
      expect(b!.x).toBeGreaterThan(a!.x + a!.width);
      expect(a!.x).toBeGreaterThanOrEqual(photo!.x);
      expect(b!.x + b!.width).toBeLessThanOrEqual(photo!.x + photo!.width);
      expect(Math.abs((a!.x + b!.x + b!.width) / 2 - (photo!.x + photo!.width / 2))).toBeLessThan(2);
    });
  }

  for (const [w, h] of [[1280, 800], [1920, 1200], [2560, 1440], [1024, 700], [800, 1100]]) {
    test(`the cafe pop-up has a maximum size, is centred, and keeps a 9:16 portrait photo at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/cafe/sanfo-coffee");
      const main = page.getByRole("main", { name: "Sanfo Coffee" });
      const photo = page.getByRole("group", { name: "Sanfo Coffee photos" });
      await expect(photo).toBeVisible();
      const [m, p] = await Promise.all([main.boundingBox(), photo.boundingBox()]);
      expect(m!.height).toBeLessThanOrEqual(820.5); // never taller than 820px
      expect(m!.width).toBeLessThanOrEqual(921.5); // never wider than ~920px
      expect(p!.width / p!.height).toBeCloseTo(9 / 16, 2); // always standard portrait
      expect(Math.abs(m!.x - (w - (m!.x + m!.width)))).toBeLessThan(2); // centred sideways
      expect(m!.x).toBeGreaterThanOrEqual(0);
      expect(m!.x + m!.width).toBeLessThanOrEqual(w);
      expect(m!.y + m!.height).toBeLessThanOrEqual(h);
      // The details column stays readable and the comment bar is not clipped.
      expect(m!.width - p!.width).toBeGreaterThanOrEqual(319);
      await expect(page.getByRole("link", { name: "Privacy Policy" })).toBeInViewport({ ratio: 1 });
    });
  }

  test("the back and directions bar is exactly as wide as the pop-up", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1200 });
    await page.goto("/cafe/sanfo-coffee");
    const [m, back, dir] = await Promise.all([
      page.getByRole("main", { name: "Sanfo Coffee" }).boundingBox(),
      page.getByRole("button", { name: "Back" }).boundingBox(),
      page.getByRole("link", { name: "Get directions" }).boundingBox(),
    ]);
    expect(back!.x).toBeCloseTo(m!.x, 0);
    expect(dir!.x + dir!.width).toBeCloseTo(m!.x + m!.width, 0);
  });
});

test.describe("stress: opening, going back and opening again quickly", () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "no-preference" });
  test("never reloads the site (which would replay the splash screen)", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("[data-splash]", { state: "detached", timeout: 15000 });
    await page.evaluate(() => { (window as unknown as { __sameLoad: boolean }).__sameLoad = true; }); // lost if the page reloads
    for (let i = 0; i < 4; i++) {
      await page.getByRole("link", { name: /Sanfo Coffee/ }).first().click();
      await page.getByRole("button", { name: "Back" }).click({ timeout: 10000 });
      await page.waitForTimeout(250); // tap the card again well inside the 1.5 second window
    }
    await page.getByRole("link", { name: /Sanfo Coffee/ }).first().click();
    await page.waitForTimeout(2600); // longer than the frozen-page safety net
    expect(await page.evaluate(() => (window as unknown as { __sameLoad?: boolean }).__sameLoad)).toBe(true);
    await expect(page.locator("[data-splash]")).toHaveCount(0);
    await expect(page.getByRole("main", { name: "Sanfo Coffee" })).toBeVisible();
  });
});
