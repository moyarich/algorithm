import { expect, test } from "@playwright/test";

test("growth comparison updates when complexity and input size change", async ({ page }) => {
  await page.goto("/#/docs/foundations/big-o-notation");
  const chart = page.getByRole("region", { name: "Complexity growth comparison" });
  await expect(chart).toBeVisible();
  await chart.getByRole("button", { name: "O(n log n)", exact: true }).click();
  await expect(chart.getByRole("rowheader", { name: "O(n log n)", exact: true })).toBeVisible();
  await expect(chart.getByRole("cell", { name: "24", exact: true })).toBeVisible();
  await chart.getByRole("slider").fill("16");
  await expect(chart.getByRole("cell", { name: "64", exact: true })).toBeVisible();
});

test("binary search demonstrates the remaining search space", async ({ page }) => {
  await page.goto("/#/docs/foundations/big-o-notation/logarithmic-time-halving-the-search-space");
  const simulator = page.getByRole("region", { name: "binary growth simulator" });
  await expect(simulator.getByText("Remaining candidates on a longest search path: 8")).toBeVisible();
  await simulator.getByRole("button", { name: "Step", exact: true }).click();
  await expect(simulator.getByText("Remaining candidates on a longest search path: 4")).toBeVisible();
});

test("ice cream combinations resize, advance and reset", async ({ page }) => {
  await page.goto("/#/docs/foundations/big-o-notation/quadratic-and-linearithmic-time-counting-nested-work");
  const example = page.getByRole("region", { name: "Ice cream combinations", exact: true });
  await expect(example.getByRole("cell")).toHaveCount(16);
  await example.getByRole("button", { name: "8 flavors", exact: true }).click();
  await expect(example.getByRole("cell")).toHaveCount(64);
  await example.getByRole("button", { name: "Step", exact: true }).click();
  await expect(example.getByText("1 / 64 combinations visited: Vanilla then Vanilla")).toBeVisible();
  await example.getByRole("button", { name: "Step", exact: true }).click();
  await expect(example.getByText("2 / 64 combinations visited: Vanilla then Chocolate")).toBeVisible();
  await example.getByRole("button", { name: "2 flavors", exact: true }).click();
  await expect(example.getByRole("cell")).toHaveCount(4);
  await expect(example.getByText("0 / 4 combinations visited")).toBeVisible();
});
