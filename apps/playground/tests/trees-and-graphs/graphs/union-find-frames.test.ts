import { expect, test } from "vitest";
import { unionFrames } from "../../../src/components/GraphAlgorithmsSimulator/UnionFindFrames.js";
import { unionTriangle, unionHalving } from "./fixtures.js";

test("returns the first redundant edge without accepting it", () => {
  const result = unionFrames(unionTriangle).at(-1)!;
  expect(result.edge).toEqual([2,3]);
  expect(result.accepted).toEqual([[1,2],[1,3]]);
  expect(result.note).toContain("Redundant edge");
});
test("union by rank and path halving preserve connectivity", () => {
  const frames = unionFrames(unionHalving);
  expect(frames.some(f => f.note.startsWith("Shorten parent"))).toBe(true);
  expect(frames.at(-1)?.parent[4]).toBe(1);
  expect(frames[0].parent).toEqual([0,1,2,3,4]);
});
test("acyclic edges are all accepted", () => {
  expect(unionFrames([[1,2],[2,3]]).at(-1)?.accepted).toEqual([[1,2],[2,3]]);
});
test("empty inputs and self-loops are handled", () => {
  expect(unionFrames([]).at(-1)?.note).toBe("No redundant edge");
  expect(unionFrames([[1,1]]).at(-1)?.accepted).toEqual([]);
});
test("invalid vertex labels are rejected", () => {
  expect(() => unionFrames([[-1,2]])).toThrow(RangeError);
});
