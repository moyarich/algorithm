import { test, expect } from "@playwright/test";

test("documentation navigation opens the linked page", async ({ page }) => {
  await page.goto("/#/docs");
  const main = page.getByRole("main");
  await expect(main.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  const next = main.getByRole("link", { name: /^Next page/ });
  await expect(next).toBeVisible();
  const destination = await next.getAttribute("href");
  expect(destination).toBeTruthy();
  await next.click();
  await expect(page).toHaveURL(url => url.hash === "#" + destination);
  await expect(main.getByRole("navigation", { name: "Breadcrumb" }).locator('[aria-current="page"]')).toBeVisible();
  await expect(main.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
});

test("edit links point to the current authored MDX file", async ({ page }) => {
  await page.goto("/#/docs");
  const edit = page.getByRole("link", { name: /Edit this page/ });
  await expect(edit).toHaveAttribute("href", "https://github.com/moyarich/algorithm/edit/main/docs/page.mdx");
  await expect(edit).toHaveAttribute("target", "_blank");

  await page.goto("/#/games/sliding-window/program-the-game");
  await expect(edit).toHaveAttribute("href", "https://github.com/moyarich/algorithm/edit/main/games/01-sliding-window/07-program-the-game/page.mdx");
  await expect(page.getByRole("button", { name: "Hide Console" })).toHaveAttribute("aria-expanded", "true");
  const logs = page.getByRole("log", { name: "Console" });
  await expect(logs).toBeVisible();
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(logs).toContainText("8");

  await page.goto("/#/not-a-real-page");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(edit).toHaveCount(0);
});

test("Big O runnable example uses the shared console and opens its output", async ({ page }) => {
  await page.goto("/#/docs/foundations/big-o-notation/what-does-big-o-actually-tell-us");
  const example = page.getByRole("region", { name: "Compare the work" });
  await expect(example.getByRole("button", { name: "Hide Console" })).toHaveAttribute("aria-expanded", "true");
  const logs = example.getByRole("log", { name: "Console" });
  await expect(logs).toBeVisible();
  await example.getByRole("tab", { name: "example.js" }).click();
  await example.getByRole("button", { name: "Run", exact: true }).click();
  await expect(logs).toContainText("Total:");
  await expect(logs).toContainText("First element:");
  await example.getByRole("button", { name: "Hide Console" }).click();
  await expect(logs).toBeHidden();
  await example.getByRole("button", { name: "Show Console" }).click();
  await expect(logs).toContainText("Total:");
});
