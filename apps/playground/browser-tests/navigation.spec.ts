import { test, expect } from "@playwright/test";

test("documentation navigation opens the linked page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/#\/docs$/);
  const main = page.getByRole("main");
  await expect(main.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  const next = main.getByRole("link", { name: /^Next page/ });
  const destination = await next.getAttribute("href");
  expect(destination).toBeTruthy();
  await next.click();
  await expect(page).toHaveURL(url => url.hash === "#" + destination);
  await expect(main.getByRole("navigation", { name: "Breadcrumb" }).locator('[aria-current="page"]')).toBeVisible();
  await expect(main.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
});
