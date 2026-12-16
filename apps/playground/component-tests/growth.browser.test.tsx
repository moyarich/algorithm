import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "./render.js";
import { GrowthComparison } from "../src/components/GrowthSimulator/GrowthComparison.js";
import { GrowthSimulator } from "../src/components/GrowthSimulator/GrowthSimulator.js";
import { IceCreamCombinations } from "../src/components/GrowthSimulator/IceCreamCombinations.js";

test("selecting a growth pattern and changing input updates the comparison", async () => {
  render(<GrowthComparison />);
  const choice = page.getByRole("button", { name: "O(n log n)", exact: true });
  await choice.click();
  await expect.element(choice).toHaveAttribute("aria-pressed", "true");
  const row = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "O(n log n)", exact: true }) });
  await expect.element(row.getByRole("cell", { name: "24", exact: true })).toBeVisible();
  await page.getByRole("slider").fill("16");
  await expect.element(row.getByRole("cell", { name: "64", exact: true })).toBeVisible();
});

test("binary search playback reduces the remaining candidates", async () => {
  render(<GrowthSimulator kind="binary" />);
  const remaining = page.getByLabelText("Remaining candidates");
  await expect.element(remaining).toHaveTextContent("8");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect.element(remaining).toHaveTextContent("4");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect.element(remaining).toHaveTextContent("8");
});

test("changing combination size resets traversal and updates the grid", async () => {
  render(<IceCreamCombinations />);
  const table = page.getByRole("table");
  await expect.element(table.getByRole("cell")).toHaveLength(16);
  await page.getByRole("button", { name: "8 flavors" }).click();
  await expect.element(table.getByRole("cell")).toHaveLength(64);
  const reset = page.getByRole("button", { name: "Reset", exact: true });
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect.element(reset).toBeEnabled();
  await page.getByRole("button", { name: "2 flavors" }).click();
  await expect.element(table.getByRole("cell")).toHaveLength(4);
  await expect.element(reset).toBeDisabled();
});

test("the comparison starts with simple growth on a linear axis and supports logarithmic scaling", async () => {
  render(<GrowthComparison />);
  await expect.element(page.getByRole("button", { name: "O(1) vs O(n)", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect.element(page.getByRole("button", { name: "Linear scale", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect.element(page.getByRole("img", { name: "Representative operation counts by input size, linear vertical axis" })).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect.element(page.getByRole("rowheader", { name: "O(n!)", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Logarithmic scale", exact: true }).click();
  await expect.element(page.getByRole("img", { name: "Representative operation counts by input size, logarithmic vertical axis" })).toBeVisible();
});
