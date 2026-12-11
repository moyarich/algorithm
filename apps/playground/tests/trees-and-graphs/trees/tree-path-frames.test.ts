import { expect, test } from "vitest";
import { pairFrames, pathFrames } from "../../../src/components/TraversalSimulator/TreePathFrames.js";
import { fromLevelOrder } from "../../../src/components/TraversalSimulator/TreeModel.js";
import { comparisonCases, pathSumTree, matchingPaths } from "./fixtures.js";

test.each(comparisonCases)("tree comparison $a and $b, mirror=$mirror", ({a,b,mirror,expected})=>{
  expect(pairFrames(fromLevelOrder(a),fromLevelOrder(b),mirror).at(-1)?.result).toBe(expected);
});
test("all matching paths are independent snapshots",()=>{
  const result=pathFrames(fromLevelOrder(pathSumTree),22,true).at(-1)!;
  expect(result.matches).toEqual(matchingPaths);
  expect(result.path).toEqual([]);
  expect(result.appends).toBe(result.pops);
});
test("single path search short-circuits after matching a leaf",()=>{
  const frames=pathFrames(fromLevelOrder(pathSumTree),22,false);
  expect(frames.at(-1)?.matches).toEqual([matchingPaths[0]]);
  expect(frames.some(frame=>frame.note.includes("Short-circuit"))).toBe(true);
});
test("internal nodes and empty trees are not matching leaves",()=>{
  expect(pathFrames(fromLevelOrder([5,4]),5,false).at(-1)?.result).toBe(false);
  expect(pathFrames(null,0,true).at(-1)?.result).toBe(false);
});
test("negative values can participate in a valid path",()=>{
  expect(pathFrames(fromLevelOrder([1,-2]),-1,false).at(-1)?.result).toBe(true);
});
test("broken backtracking and aliasing corrupt collected results",()=>{
  expect(pathFrames(fromLevelOrder(pathSumTree),22,true,"no-pop").at(-1)?.matches).not.toEqual(matchingPaths);
  expect(pathFrames(fromLevelOrder(pathSumTree),22,true,"no-copy").at(-1)?.matches).toEqual([[],[]]);
});
