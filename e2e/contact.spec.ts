import { expect, test } from "@playwright/test";

test("Contact Us sends visitors to Nik & Zel's socials", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Contact Us/ }).click();
  const dialog = page.getByRole("dialog", { name: "We’d love to hear from you!" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Check us out on Instagram" })).toHaveAttribute("href", "https://www.instagram.com/been.there.nz/");
  await expect(dialog.getByRole("link", { name: "Check us out on Tiktok" })).toHaveAttribute("href", "https://www.tiktok.com/@been.there.nz");
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
