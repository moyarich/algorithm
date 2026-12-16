import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "./render.js";
import { GrowthComparison, growthValue } from "../src/components/GrowthSimulator/GrowthComparison.js";
import { GrowthSimulator } from "../src/components/GrowthSimulator/GrowthSimulator.js";
import { IceCreamCombinations } from "../src/components/GrowthSimulator/IceCreamCombinations.js";

test("growth functions toggle independently without moving the axes", async () => {
  render(<GrowthComparison />);
  const linear = page.getByRole("button", { name: "O(n)", exact: true });
  const constant = page.getByRole("button", { name: "O(1)", exact: true });
  const graph = page.getByRole("img", { name: "Big O Cartesian growth graph" });
  await expect.element(graph).toBeVisible();
  await expect.element(linear).toHaveAttribute("aria-pressed", "true");
  await linear.click();
  await expect.element(linear).toHaveAttribute("aria-pressed", "false");
  await expect.element(constant).toHaveAttribute("aria-pressed", "true");
  await linear.click();
  await expect.element(linear).toHaveAttribute("aria-pressed", "true");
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


test("graph navigation preserves curve visibility and supports resetting the view", async () => {
  render(<GrowthComparison />);
  const curve = page.getByRole("button", { name: "O(n²)", exact: true });
  await curve.click();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await page.getByRole("button", { name: "Pan right", exact: true }).click();
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  await expect.element(curve).toHaveAttribute("aria-pressed", "false");
});
