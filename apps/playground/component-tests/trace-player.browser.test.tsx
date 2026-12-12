import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "./render.js";
import { TracePlayer } from "../src/components/TracePlayer/TracePlayer.js";

test("steps, resets, and disables controls at boundaries", async () => {
  render(<TracePlayer frames={["first", "second"]} render={frame => <p>{frame}</p>}/>);
  const step = page.getByRole("button", { name: "Step", exact: true });
  const back = page.getByRole("button", { name: "Back", exact: true });
  await expect.element(back).toBeDisabled();
  await step.click();
  await expect.element(page.getByText("second", {exact:true})).toBeVisible();
  await expect.element(step).toBeDisabled();
  await back.click();
  await expect.element(page.getByText("first", {exact:true})).toBeVisible();
  await step.click();
  await page.getByRole("button", {name:"Reset",exact:true}).click();
  await expect.element(page.getByText("Step 1 of 2")).toBeVisible();
});
test("autoplay reaches the final frame", async () => {
  render(<TracePlayer frames={[0,1]} render={frame => <p>Value: {frame}</p>}/>);
  await page.getByRole("button",{name:"Play",exact:true}).click();
  await expect.element(page.getByText("Value: 1")).toBeVisible();
  await expect.element(page.getByRole("button",{name:"Step",exact:true})).toBeDisabled();
});
