import { expect, test } from "@playwright/test";

test("a visitor can send feedback from the landing page", async ({ page }) => {
  let posted: unknown;
  await page.route("**/api/messages", async (route) => {
    posted = route.request().postDataJSON();
    await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ status: "pending" }) });
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Contact Us/ }).click();
  const dialog = page.getByRole("dialog", { name: "Contact Us" });
  await expect(dialog).toBeVisible();
  await dialog.getByText("Feedback on the site").click();
  await dialog.getByRole("textbox", { name: "Message" }).fill("Love the map!");
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Thanks! Your message was sent to Nik & Zel.")).toBeVisible();
  expect(posted).toEqual({ topic: "feedback", body: "Love the map!" });
});
