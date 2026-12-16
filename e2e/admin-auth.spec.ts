import { expect, test } from "@playwright/test";

test.describe("admin gate (logged out)", () => {
  for (const path of ["/admin", "/admin/cafes", "/admin/cafes/new", "/admin/cafes/order", "/admin/comments"]) {
    test(`${path} redirects to the login page`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login$/);
      await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();
    });
  }

  test("login page is not indexed and shows a notice when Supabase is not configured", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByText("Sign-in is not set up yet")).toBeVisible();
  });
});
