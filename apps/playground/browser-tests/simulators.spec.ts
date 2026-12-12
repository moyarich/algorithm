import { test, expect, type Locator } from "@playwright/test";

async function finish(trace: Locator) {
  const step = trace.getByRole("button", { name: "Step", exact: true });
  for (let i = 0; i < 200 && await step.isEnabled(); i++) await step.click();
  await expect(step).toBeDisabled();
}

test("tree BFS renders nodes and supports step, back, reset and completion", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/docs/trees-and-graphs/tree-bfs-and-binary-search-trees/binary-tree-level-order-traversal");
  const trace = page.getByRole("region", { name: "Algorithm trace" }).first();
  await expect(trace.locator(".react-flow__node")).toHaveCount(5);
  await expect(trace.locator(".react-flow__edge")).toHaveCount(4);
  await expect(trace.getByText(/^Step 1 of /)).toBeVisible();
  await trace.getByRole("button", { name: "Step", exact: true }).click();
  await expect(trace.getByText(/^Step 2 of /)).toBeVisible();
  await trace.getByRole("button", { name: "Back", exact: true }).click();
  await expect(trace.getByText(/^Step 1 of /)).toBeVisible();
  await finish(trace);
  await expect(trace).toContainText("Result: [[3],[9,20],[15,7]]");
  await trace.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(trace.getByText(/^Step 1 of /)).toBeVisible();
  expect(errors).toEqual([]);
});

test("graph assessment accepts a keyboard-accessible vertex selection", async ({ page }) => {
  await page.goto("/#/docs/trees-and-graphs/graph-representation-and-traversal/bfs-on-a-graph");
  const assessment = page.getByRole("region", { name: "Graph traversal exercise" });
  const choices = assessment.getByRole("group", { name: "Select a vertex" });
  await expect(assessment.locator(".react-flow__node")).toHaveCount(6);
  await choices.getByRole("button", { name: "A", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(assessment.getByText("Correct.", { exact: true })).toBeVisible();
  await expect(choices.getByRole("button", { name: "A", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("tabulation displays the correct answer for four stairs", async ({ page }) => {
  await page.goto("/#/docs/algorithm-design/tabulation-and-two-dimensional-dp/climbing-stairs-execute-the-table");
  const simulator = page.getByRole("region", { name: "One-dimensional dynamic programming" }).first();
  await simulator.getByLabel("Steps").selectOption("4");
  const trace = simulator.getByRole("region", { name: "Algorithm trace" });
  await finish(trace);
  await expect(trace).toContainText("Result: 5");
  await expect(trace.getByRole("table", { name: "Dynamic programming state table" })).toBeVisible();
});
