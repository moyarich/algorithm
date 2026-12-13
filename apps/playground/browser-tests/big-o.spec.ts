import { expect, test } from "@playwright/test";

test("Big O overview compares growth and navigates into the rewritten lesson", async ({ page }) => {
  await page.goto("/#/docs/foundations/big-o-notation");
  const chart = page.getByRole("region", { name: "Complexity growth comparison" });
  await expect(chart).toBeVisible();
  await chart.getByRole("button", { name: "O(n log n)", exact: true }).click();
  await expect(chart.getByRole("rowheader", { name: "O(n log n)", exact: true })).toBeVisible();
  await expect(chart.getByRole("cell", { name: "24", exact: true })).toBeVisible();
  await chart.getByRole("slider").fill("16");
  await expect(chart.getByRole("cell", { name: "64", exact: true })).toBeVisible();
  await page.locator("#main").getByRole("link", { name: "What does Big O actually tell us?", exact: true }).click();
  await expect(page).toHaveURL(/\/big-o-notation\/what-does-big-o-actually-tell-us$/);
  await expect(page.getByRole("heading", { name: "First, count work instead of seconds" })).toBeVisible();
  await page.getByRole("tab", { name: "TypeScript", exact: true }).click();
  await expect(page.getByRole("tabpanel").filter({ hasText: "const numbers: number[]" })).toBeVisible();
});

test("binary search demonstrates the remaining search space", async ({ page }) => {
  await page.goto("/#/docs/foundations/big-o-notation/logarithmic-time-halving-the-search-space");
  const simulator = page.getByRole("region", { name: "binary growth simulator" });
  await expect(simulator.getByText("Remaining candidates on a longest search path: 8")).toBeVisible();
  await simulator.getByRole("button", { name: "Step", exact: true }).click();
  await expect(simulator.getByText("Remaining candidates on a longest search path: 4")).toBeVisible();
});

test("practice lesson reveals the reasoning, not only the answer", async ({ page }) => {
  await page.goto("/#/docs/foundations/big-o-notation/practice-derive-big-o-instead-of-memorizing-it");
  await page.getByText("Check your answer", { exact: true }).first().click();
  await expect(page.getByText("14 then 18. Work is 10 + n, which is Θ(n).")).toBeVisible();
});
