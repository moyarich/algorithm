import { test, expect } from "@playwright/test";
test("language tabs expose the selected code and support keyboard navigation", async ({ page }) => {
  await page.goto("/#/docs/trees-and-graphs/tree-fundamentals-and-dfs/path-sum");
  const tabs = page.getByRole("tablist", { name: "Code examples" }).first();
  const python = tabs.getByRole("tab", { name: "Python" });
  const javascript = tabs.getByRole("tab", { name: "JavaScript" });
  await expect(python).toHaveAttribute("aria-selected", "true");
  await javascript.click();
  await expect(javascript).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "JavaScript" }).first()).toContainText("function hasPathSum");
  await javascript.press("ArrowLeft");
  await expect(python).toBeFocused();
  await expect(python).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Copy Python code" }).first()).toBeVisible();
});
