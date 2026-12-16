import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "./render.js";
import { GrowthComparison, growthValue } from "../src/components/GrowthSimulator/GrowthComparison.js";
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
  await expect.element(page.getByRole("img", { name: "Growth functions by input size, linear vertical axis" })).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect.element(page.getByRole("rowheader", { name: "O(n!)", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Logarithmic scale", exact: true }).click();
  await expect.element(page.getByRole("img", { name: "Growth functions by input size, logarithmic vertical axis" })).toBeVisible();
});

test.each([
  ["constant", 1], ["binary", 3], ["linear", 8], ["n-log-n", 24],
  ["square", 64], ["subsets", 256], ["permutations", 40320],
] as const)("plots the mathematical %s function", (kind, expected) => {
  expect(growthValue(kind, 8)).toBe(expected);
});

test("logarithmic curves use mathematical values rather than rounded probe counts", () => {
  expect(growthValue("binary", 1)).toBe(0);
  expect(growthValue("binary", 3)).toBeCloseTo(Math.log2(3));
  expect(growthValue("n-log-n", 3)).toBeCloseTo(3 * Math.log2(3));
});

test("each individual complexity resets to a linear axis", async () => {
  render(<GrowthComparison />);
  for (const label of ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)", "O(n!)"]) {
    await page.getByRole("button", { name: "All", exact: true }).click();
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect.element(page.getByRole("button", { name: "Linear scale", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect.element(page.getByRole("rowheader", { name: label, exact: true })).toBeVisible();
  }
});
