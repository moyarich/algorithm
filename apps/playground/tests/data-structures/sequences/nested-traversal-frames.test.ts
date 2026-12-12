import { expect, test } from "vitest";
import { nestedFrames } from "../../../src/components/DataStructureSimulator/NestedTraversalFrames.js";
import { nestedInput } from "./fixtures.js";
test.each(["recursive","stack"] as const)("%s flattens in original order",mode=>{
  expect(nestedFrames(nestedInput,mode).at(-1)?.output).toEqual([1,2,3,4,5,6]);
});
test("queue snapshots level size",()=>{
  expect(nestedFrames(nestedInput,"queue").at(-1)?.groups).toEqual([[1,6],[2,3,4],[5]]);
  expect(nestedFrames(nestedInput,"queue",true).at(-1)?.groups).not.toEqual([[1,6],[2,3,4],[5]]);
});
test("empty nested input is safe",()=>{
  expect(nestedFrames([],"stack").at(-1)?.output).toEqual([]);
});
