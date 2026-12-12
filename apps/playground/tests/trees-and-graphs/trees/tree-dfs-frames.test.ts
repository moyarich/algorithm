import { expect, test } from "vitest";
import { treeDfsFrames } from "../../../src/components/TraversalSimulator/TreeDfsFrames.js";
import { sparseTree, skewedTree, traversalCases } from "./fixtures.js";

test.each(traversalCases)("%s traversal", (mode, expected) => {
  expect(treeDfsFrames(mode, sparseTree).at(-1)?.output).toEqual(expected);
});
test("depth counts nodes and handles empty trees", () => {
  expect(treeDfsFrames("depth", sparseTree).at(-1)?.result).toBe(3);
  expect(treeDfsFrames("depth", []).at(-1)?.result).toBe(0);
});
test("balance propagates failure from a skewed subtree", () => {
  expect(treeDfsFrames("balance", skewedTree).at(-1)?.result).toBe(false);
  expect(treeDfsFrames("balance", sparseTree).at(-1)?.result).toBe(true);
});
test("diameter counts edges rather than nodes", () => {
  expect(treeDfsFrames("diameter", sparseTree).at(-1)?.result).toBe(4);
  expect(treeDfsFrames("diameter", [1]).at(-1)?.result).toBe(0);
});
test("inversion preserves node identities and original snapshots", () => {
  const frames = treeDfsFrames("invert", sparseTree);
  expect(frames[0].nodes[0]).toMatchObject({ id: 0, left: 1, right: 2 });
  expect(frames.at(-1)?.nodes[0]).toMatchObject({ id: 0, left: 2, right: 1 });
  expect(frames.at(-1)?.nodes.map(n => n.id).sort()).toEqual([0, 1, 2, 3, 4, 5]);
});
