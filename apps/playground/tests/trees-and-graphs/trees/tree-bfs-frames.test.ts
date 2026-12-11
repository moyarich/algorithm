import { expect, test } from "vitest";
import { treeBfsFrames, type Mode } from "../../../src/components/TraversalSimulator/TreeBfsFrames.js";
import { fromLevelOrder } from "../../../src/components/TraversalSimulator/TreeModel.js";
import { levelTree } from "./fixtures.js";

const cases: [Mode, number | number[] | number[][]][] = [
  ["levels", [[3], [9, 20], [15, 7]]],
  ["dfs-levels", [[3], [9, 20], [15, 7]]],
  ["right", [3, 20, 7]],
  ["left", [3, 9, 15]],
  ["largest", [3, 20, 15]],
  ["average", [3, 14.5, 11]],
  ["bottom", [[15, 7], [9, 20], [3]]],
  ["width", 2],
  ["minimum", 2],
  ["zigzag", [[3], [20, 9], [15, 7]]],
];
test.each(cases)("%s produces expected result", (mode, expected) => {
  expect(treeBfsFrames(fromLevelOrder(levelTree), mode).at(-1)?.answer).toEqual(expected);
});
test("minimum depth exits before visiting deeper nodes", () => {
  const final = treeBfsFrames(fromLevelOrder(levelTree), "minimum").at(-1)!;
  expect(final.visited).toHaveLength(2);
});
test("empty tree has zero depth and empty levels", () => {
  expect(treeBfsFrames(null, "minimum").at(-1)?.answer).toBe(0);
  expect(treeBfsFrames(null, "levels").at(-1)?.answer).toEqual([]);
});
test("rereading queue length breaks level boundaries", () => {
  expect(treeBfsFrames(fromLevelOrder(levelTree), "levels", true).at(-1)?.answer).not.toEqual(cases[0][1]);
});
