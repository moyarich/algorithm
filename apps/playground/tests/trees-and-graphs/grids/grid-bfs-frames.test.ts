import { expect, test } from "vitest";
import { gridBfsFrames } from "../../../src/components/DataStructureSimulator/GridBfsFrames.js";
import { shortestGridCases } from "./fixtures.js";
test.each(shortestGridCases)("grid $grid distance $distance",({grid,distance})=>{
  const final=gridBfsFrames(grid).at(-1)!;
  expect(final.result).toBe(distance);
  expect(final.path).toHaveLength(distance<0?0:distance+1);
});
test("rejects ragged grids",()=>{
  expect(()=>gridBfsFrames([[0],[0,0]])).toThrow(RangeError);
});
