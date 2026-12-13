import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "./render.js";
import { CodeGroup, CodeTab } from "../src/components/ui/CodeGroup/CodeGroup.js";

test("code tabs switch visible content and support keyboard navigation", async () => {
  render(<CodeGroup><CodeTab label="Python"><pre>print(1)</pre></CodeTab><CodeTab label="JavaScript"><pre>console.log(1)</pre></CodeTab></CodeGroup>);
  const python = page.getByRole("tab", { name: "Python" });
  const javascript = page.getByRole("tab", { name: "JavaScript" });
  await expect.element(python).toHaveAttribute("aria-selected", "true");
  await javascript.click();
  await expect.element(javascript).toHaveAttribute("aria-selected", "true");
  await expect.element(page.getByRole("tabpanel", { name: "JavaScript" })).toHaveTextContent("console.log(1)");
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(python).toHaveFocus();
  await expect.element(python).toHaveAttribute("aria-selected", "true");
});
