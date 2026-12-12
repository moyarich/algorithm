import { expect, test } from "vitest";
import { spreadFrames } from "../../../src/components/GraphAlgorithmsSimulator/SpreadFrames.js";
import { spreadCases } from "./fixtures.js";

test.each(spreadCases)("multi-source spread returns $result for $grid", ({grid,result}) => {
  expect(spreadFrames(grid).at(-1)?.note).toBe("Result: " + result);
});
test("snapshots preserve original input and record each infection only once", () => {
  const grid = [[2,1,1]];
  const frames = spreadFrames(grid);
  expect(frames[0].grid).toEqual(grid);
  expect(frames.at(-1)?.grid).toEqual([[2,2,2]]);
  expect(frames.filter(f => f.note.startsWith("Discover"))).toHaveLength(2);
  expect(frames.at(-1)?.minute).toBe(2);
});
