import { expect, test } from "vitest";
import { stackPatternFrames } from "../../../src/components/DataStructureSimulator/StackPatternFrames.js";
import { bracketCases, rpnCases, temperatureCases, duplicateMinimum, growthInput } from "./fixtures.js";

test.each(bracketCases)("brackets %s produce %s", (input, expected) => {
  expect(stackPatternFrames("parentheses", [...input]).at(-1)?.output).toBe(expected);
});
test.each(rpnCases)("evaluates $input", ({ input, expected }) => {
  expect(stackPatternFrames("rpn", input).at(-1)?.output).toBe(expected);
});
test("reversing operands breaks subtraction", () => {
  expect(stackPatternFrames("rpn", ["3","4","-"], true).at(-1)?.output).toBe("1");
});
test("array growth copies existing items and doubles capacity", () => {
  const frames = stackPatternFrames("array-stack", growthInput);
  expect(frames.at(-1)).toMatchObject({ capacity: 8, writes: 9, stack: [...growthInput] });
  expect(frames[0].stack).toEqual([]);
});
test("linked stack pops in LIFO order and handles underflow", () => {
  const frames = stackPatternFrames("linked-stack", ["1","2","pop","pop","pop"]);
  expect(frames.filter(f => f.note.startsWith("Set top")).map(f => f.output)).toEqual(["2","1"]);
  expect(frames.some(f => f.note.startsWith("Underflow"))).toBe(true);
  expect(frames.at(-1)?.stack).toEqual([]);
});
test("duplicate minimums survive removal of one copy", () => {
  const frames = stackPatternFrames("min-stack", duplicateMinimum);
  expect(frames.filter(f => f.note.startsWith("Minimum:")).map(f => f.output)).toEqual(["3","3","5"]);
  expect(stackPatternFrames("min-stack", duplicateMinimum, true).filter(f => f.note.startsWith("Minimum:")).map(f => f.output)).not.toEqual(["3","3","5"]);
});
test.each(temperatureCases)("warmer days for $input", ({ input, expected }) => {
  expect(stackPatternFrames("temperatures", input).at(-1)?.output).toBe(expected);
});
