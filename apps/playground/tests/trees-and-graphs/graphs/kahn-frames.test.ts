import { expect, test } from "vitest";
import { kahnFrames } from "../../../src/components/GraphAlgorithmsSimulator/KahnFrames.js";
import { diamond, blockedGraph, topologicalCases } from "./fixtures.js";

test.each(topologicalCases)("topological order: $graph.label", ({ graph, order }) => {
  const result = kahnFrames(graph).at(-1)!;
  expect(result.result).toEqual(order);
  expect(result.indegree.every(n => n === 0)).toBe(true);
  for (const [a,b] of graph.edges) expect(order.indexOf(a)).toBeLessThan(order.indexOf(b));
});
test("a dependent is released only after every prerequisite", () => {
  const frames = kahnFrames(diamond);
  const release = frames.find(frame => frame.note === "Release vertex 3")!;
  expect(release.order).toEqual([0,1,2]);
  expect(release.indegree[3]).toBe(0);
  expect(frames[0].indegree).toEqual([0,1,1,2]);
});
test("cycles block downstream vertices while independent vertices complete", () => {
  const result = kahnFrames(blockedGraph).at(-1)!;
  expect(result.result).toEqual([]);
  expect(result.order).toEqual([0,4]);
  expect(result.indegree).toEqual([0,1,1,1,0]);
});
test("self-loop prevents topological completion", () => {
  expect(kahnFrames({label:"Self-loop",size:1,edges:[[0,0]]}).at(-1)?.result).toEqual([]);
});
test("rejects out-of-range endpoints", () => {
  expect(() => kahnFrames({label:"Invalid",size:2,edges:[[0,2]]})).toThrow(RangeError);
});
