import { test, expect } from "@playwright/test";
test("lesson navigation and comprehension disclosure", async ({ page }) => {
  await page.goto("/#/docs/trees-and-graphs/tree-fundamentals-and-dfs/path-sum");
  await expect(page.getByRole("heading", { name: "Spend exactly the available budget" })).toBeVisible();
  await page.getByText("Check your answer", { exact: true }).last().click();
  await expect(page.getByText("No. The path must reach a leaf.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Next page", exact: true }).click();
  await expect(page).toHaveURL(/path-sum-ii-the-append-recurse-undo-cycle$/);
});
