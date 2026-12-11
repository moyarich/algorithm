import { expect, test } from "vitest";
import { memoFrames } from "../../../src/components/DesignSimulator/MemoDecisions.js";
import { recursionFrames } from "../../../src/components/RecursionSimulator/RecursionFrames.js";
import { factorialCases, fibonacciCases, invalidInputs } from "./fixtures.js";

test.each(factorialCases)("factorial(%i) returns %i", (n, result) => {
  const frames = recursionFrames(n, "factorial");
  expect(frames.at(-1)?.note).toBe(`factorial(${n}) returns ${result}`);
  expect(frames.at(-1)?.stack).toEqual([]);
});

test.each(fibonacciCases)("fibonacci(%i) returns %i", (n, result) => {
  expect(recursionFrames(n, "fibonacci").at(-1)?.note).toBe(`fibonacci(${n}) returns ${result}`);
});

test("memoization reduces calls while preserving the answer", () => {
  const naive = recursionFrames(7, "fibonacci").at(-1)!;
  const memo = recursionFrames(7, "memo").at(-1)!;
  expect(memo.note).toBe("memo(7) returns 13");
  expect(memo.calls).toBeLessThan(naive.calls);
});

test("snapshots preserve historical call stacks", () => {
  const frames = recursionFrames(4, "factorial");
  expect(frames[0].stack).toEqual([]);
  expect(frames[1].stack).toEqual(["factorial(4)"]);
  expect(Math.max(...frames.map(f => f.stack.length))).toBe(5);
});

test.each(invalidInputs)("rejects invalid input %s", n => {
  expect(() => recursionFrames(n, "factorial")).toThrow(RangeError);
});

test.each(fibonacciCases)("introductory and detailed traces agree for Fibonacci %i", (n, result) => {
  for (const memo of [false,true]) {
    const mode=memo?"memo":"fibonacci";
    const intro=recursionFrames(n,mode);
    const detailed=memoFrames({mode:"fibonacci",n,values:[],memo}).at(-1)!;
    expect(intro.at(-1)?.note).toBe(mode+"("+n+") returns "+result);
    expect(intro.at(-1)?.calls).toBe(detailed.calls);
    expect(intro.at(-1)?.stack).toEqual([]);
    expect(intro.filter(frame=>frame.note.startsWith("Enter "))).toHaveLength(detailed.calls);
  }
});
