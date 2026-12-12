import { expect, test } from "vitest";
import { depthFirstFrames } from "../../../src/components/GraphAlgorithmsSimulator/GraphDepthFirstFrames.js";
import { diamond, cycleCases } from "./fixtures.js";

test.each(cycleCases)("detects cycles in $label", graph => {
  expect(depthFirstFrames(graph,"undirected-cycle").at(-1)?.cycle).toBe(true);
  expect(depthFirstFrames(graph,"directed-cycle").at(-1)?.cycle).toBe(true);
});
test("parent edges do not create undirected cycles", () => {
  expect(depthFirstFrames({label:"Forest",size:5,edges:[[0,1],[2,3]]},"undirected-cycle").at(-1)?.cycle).toBe(false);
});
test("shared finished dependency is not a directed cycle", () => {
  const result = depthFirstFrames(diamond,"directed-cycle").at(-1)!;
  expect(result.cycle).toBe(false);
  expect(result.states).toEqual(["DONE","DONE","DONE","DONE"]);
});
test("reverse finish order respects every prerequisite", () => {
  const frames = depthFirstFrames(diamond,"dfs-topological");
  const result = frames.at(-1)!;
  expect(result.order).toHaveLength(diamond.size);
  for (const [a,b] of diamond.edges) expect(result.order!.indexOf(a)).toBeLessThan(result.order!.indexOf(b));
  expect(frames[0].states).toEqual(Array(diamond.size).fill("UNSEEN"));
});
test("cyclic graph has no topological order", () => {
  expect(depthFirstFrames(cycleCases[0],"dfs-topological").at(-1)?.order).toBeUndefined();
});
test("invalid endpoints are rejected", () => {
  expect(() => depthFirstFrames({label:"Invalid",size:1,edges:[[0,1]]},"directed-cycle")).toThrow(RangeError);
});
