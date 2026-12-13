import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "./render.js";
import { TreeBfsSimulator } from "../src/components/TraversalSimulator/TreeBfsSimulator.js";
import { GraphAssessment } from "../src/components/GraphRepresentationSimulator/GraphAssessment.js";
import { TabulationSimulator } from "../src/components/DesignSimulator/TabulationSimulator.js";

async function finish() {
  const step = page.getByRole("button", { name: "Step", exact: true });
  for (let i = 0; i < 200; i++) {
    if ((await step.element() as HTMLButtonElement).disabled) break;
    await step.click();
  }
  await expect.element(step).toBeDisabled();
}

test("tree traversal reaches the final level-order result", async () => {
  render(<TreeBfsSimulator />);
  await finish();
  await expect.element(page.getByText("Result: [[3],[9,20],[15,7]]", { exact: true })).toBeVisible();
});

test("graph traversal accepts keyboard selection", async () => {
  render(<GraphAssessment mode="bfs" />);
  const vertex = page.getByRole("group", { name: "Select a vertex" }).getByRole("button", { name: "A", exact: true });
  (vertex.element() as HTMLElement).focus();
  await expect.element(vertex).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(vertex).toHaveAttribute("aria-pressed", "true");
});

test("tabulation computes the selected stair count", async () => {
  render(<TabulationSimulator />);
  await page.getByLabelText("Steps").selectOptions("4");
  await finish();
  await expect.element(page.getByText("Result: 5", { exact: true })).toBeVisible();
});
