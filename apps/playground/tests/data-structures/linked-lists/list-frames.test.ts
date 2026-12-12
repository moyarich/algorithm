import { expect, test } from "vitest";
import { listFrames } from "../../../src/components/LinkedListSimulator/ListFrames.js";
import { listValues, middleCases } from "./fixtures.js";

test("traversal visits every node in order", () => {
  const frames = listFrames(listValues, "traverse");
  expect(frames.filter(f => f.active >= 0).map(f => f.nodes[f.active])).toEqual(listValues);
  expect(frames.at(-1)?.active).toBe(-1);
});

test("reversal preserves the original input and trace snapshots", () => {
  const frames = listFrames(listValues, "reverse");
  expect(frames.at(-1)?.nodes).toEqual([...listValues].reverse());
  expect(frames[0].nodes).toEqual(listValues);
  expect(listValues).toEqual([1, 2, 3, 4, 5]);
});

test("insertion and deletion update the head", () => {
  expect(listFrames(listValues, "insert").at(-1)?.nodes).toEqual([9, ...listValues]);
  expect(listFrames(listValues, "delete").at(-1)?.nodes).toEqual(listValues.slice(1));
});

test.each(middleCases)("middle index for $values is $index", ({ values, index }) => {
  expect(listFrames(values, "middle").at(-1)?.active).toBe(index);
});

test("empty list traversal and reversal are safe", () => {
  expect(listFrames([], "traverse").at(-1)?.nodes).toEqual([]);
  expect(listFrames([], "reverse").at(-1)?.nodes).toEqual([]);
});
