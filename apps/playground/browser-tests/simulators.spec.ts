import { test, expect, type Locator } from "@playwright/test";

async function finish(trace: Locator) {
  const step = trace.getByRole("button", { name: "Step", exact: true });
  for (let i = 0; i < 200 && await step.isEnabled(); i++) await step.click();
  await expect(step).toBeDisabled();
}

test("tree BFS reaches the correct result without browser errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/#/docs/trees-and-graphs/tree-bfs-and-binary-search-trees/binary-tree-level-order-traversal");
  const trace = page.getByRole("region", { name: "Algorithm trace" }).first();
  await finish(trace);
  await expect(trace).toContainText("Result: [[3],[9,20],[15,7]]");
  expect(errors).toEqual([]);
});

test("graph assessment accepts a keyboard-accessible vertex selection", async ({ page }) => {
  await page.goto("/#/docs/trees-and-graphs/graph-representation-and-traversal/bfs-on-a-graph");
  const assessment = page.getByRole("region", { name: "Graph traversal exercise" });
  const choices = assessment.getByRole("group", { name: "Select a vertex" });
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
