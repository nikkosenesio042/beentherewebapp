import { expect, test } from "@playwright/test";

test("an unknown cafe link is a 404", async ({ page }) => {
  const res = await page.goto("/cafe/does-not-exist");
  expect(res?.status()).toBe(404);
});

test("a draft cafe is a 404 even though its link is guessable", async ({ page }) => {
  const res = await page.goto("/cafe/draft-cafe-hidden");
  expect(res?.status()).toBe(404);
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

  test("two reel chips sit just above the sheet, share the width, and open the reels in new tabs", async ({ page }) => {
    await page.goto("/cafe/sanfo-coffee");
    const tt = page.getByRole("link", { name: "Watch it on Tiktok" }).filter({ visible: true });
    const ig = page.getByRole("link", { name: "Watch it on Instagram" }).filter({ visible: true });
    await expect(tt).toHaveCount(1);
    const [a, b, sheet] = await Promise.all([tt.boundingBox(), ig.boundingBox(), page.getByRole("region", { name: "Cafe details" }).boundingBox()]);
    expect(Math.abs(a!.width - b!.width)).toBeLessThan(2); // equal halves
    expect(a!.x).toBeCloseTo(16, 0);
    expect(b!.x + b!.width).toBeCloseTo(390 - 16, 0);
    expect(sheet!.y - (a!.y + a!.height)).toBeCloseTo(16, 0); // 16px above the sheet
    expect(a!.height).toBeCloseTo(26, 0);
    // Nothing is cut off at phone width.
    for (const chip of [tt, ig]) expect(await chip.locator("span").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(tt).toHaveAttribute("target", "_blank");
    // They fade away when the sheet opens, so they never crowd the top buttons.
    await page.getByRole("button", { name: "Expand details" }).click();
    await expect(tt.locator("xpath=..")).toHaveCSS("opacity", "0");
    await expect(tt.locator("xpath=..")).toHaveCSS("pointer-events", "none");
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

  test("the reel chips hug the photo's bottom-left corner", async ({ page }) => {
    await page.goto("/cafe/sanfo-coffee");
    const tt = page.getByRole("link", { name: "Watch it on Tiktok" }).filter({ visible: true });
    const ig = page.getByRole("link", { name: "Watch it on Instagram" }).filter({ visible: true });
    await expect(tt).toHaveCount(1);
    const [a, b, photo] = await Promise.all([tt.boundingBox(), ig.boundingBox(), page.getByAltText("Sanfo Coffee photo 1 of 5").boundingBox()]);
    expect(a!.x - photo!.x).toBeCloseTo(16, 0);
    expect(photo!.y + photo!.height - (a!.y + a!.height)).toBeCloseTo(16, 0);
    expect(b!.x - (a!.x + a!.width)).toBeCloseTo(8, 0);
    expect(b!.x + b!.width).toBeLessThan(photo!.x + photo!.width); // fits inside the photo
  });
});
