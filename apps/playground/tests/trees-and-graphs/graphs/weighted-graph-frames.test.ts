import { expect, test } from "vitest";
import { dijkstraFrames, heapFrames } from "../../../src/components/GraphAlgorithmsSimulator/WeightedGraphFrames.js";
import { weightedCases, weightedNetwork } from "./fixtures.js";

test.each(weightedCases)("shortest paths: $network.label", ({ network, distances, delay }) => {
  const result = dijkstraFrames(network).at(-1)!;
  expect(result.distances.slice(1)).toEqual(distances);
  expect(result.result).toBe(delay);
  expect(result.heap).toEqual([]);
});
test("stale proposals do not finalize a vertex twice", () => {
  const frames = dijkstraFrames(weightedNetwork);
  expect(frames.some(frame => frame.note.startsWith("Skip stale"))).toBe(true);
  expect(frames.at(-1)?.settled).toEqual([1,3,2,4]);
  expect(frames[0].distances.slice(1)).toEqual([0,Infinity,Infinity,Infinity]);
});
test("priority queue orders equal distances by vertex", () => {
  expect(heapFrames().at(-1)?.removed).toEqual([[1,0],[1,3],[3,1],[5,2]]);
});
test("rejects invalid weights and endpoints", () => {
  expect(() => dijkstraFrames({label:"Negative",size:2,edges:[[1,2,-1]]})).toThrow();
  expect(() => dijkstraFrames({label:"Infinite",size:2,edges:[[1,2,Infinity]]})).toThrow();
  expect(() => dijkstraFrames({label:"Invalid",size:2,edges:[[1,3,1]]})).toThrow(RangeError);
  expect(() => dijkstraFrames({label:"Empty",size:0,edges:[]})).toThrow(RangeError);
});
