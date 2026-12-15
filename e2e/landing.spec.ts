import { expect, test } from "@playwright/test";

test.describe("landing on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("drawer starts collapsed with only the latest cafe, expands, and a card opens its cafe", async ({ page }) => {
    await page.goto("/");
    const cards = page.getByRole("link").filter({ has: page.getByRole("heading", { level: 2 }) });
    await expect(cards.first()).toBeVisible();
    await expect(cards.nth(1)).toBeHidden();

    await page.getByRole("button", { name: "Expand cafe list" }).click();
    await expect(cards.nth(1)).toBeVisible();
    await expect(cards.nth(2)).toBeVisible();

    await cards.first().click();
    await expect(page).toHaveURL(/\/cafe\/sanfo-coffee$/);
  });

  test("city chips filter the list", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Expand cafe list" }).click();
    await page.getByRole("group", { name: "Filter by city" }).getByRole("button", { name: "Makati" }).click();
    const headings = page.getByRole("heading", { level: 2 });
    await expect(headings).toHaveText(["Coze Coffee", "Roadrunner Coffee"]);
  });
});

test.describe("landing on a desktop", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("shows the sidebar with every cafe and a pin for each", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(6);
    for (let i = 0; i < 6; i++) await expect(page.getByRole("heading", { level: 2 }).nth(i)).toBeVisible();
    await expect(page.locator("[data-map] button")).toHaveCount(6);
    await expect(page.getByRole("button", { name: "Expand cafe list" })).toBeHidden();
  });
});
