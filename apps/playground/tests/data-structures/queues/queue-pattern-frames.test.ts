import { expect, test } from "vitest";
import { queuePatternFrames } from "../../../src/components/DataStructureSimulator/QueuePatternFrames.js";
import { expectedFifo, recentCounts, averageCases } from "./fixtures.js";

test("array queue preserves FIFO with both physical storage strategies", () => {
  const shift = queuePatternFrames("array-queue");
  const offset = queuePatternFrames("array-queue", true);
  const removed = (frames: typeof shift) => frames.filter(f => f.note.startsWith("Dequeue")).map(f => f.result);
  expect(removed(shift)).toEqual(removed(offset));
  expect(shift.at(-1)!.moves).toBeGreaterThan(offset.at(-1)!.moves);
});
test("ring wraps, refuses overflow, and drains", () => {
  const frames = queuePatternFrames("ring");
  expect(frames.some(f => f.note.startsWith("Full:"))).toBe(true);
  expect(frames.every(f => f.slots.length === 6 && f.size <= 6)).toBe(true);
  expect(frames.at(-1)).toMatchObject({ size: 0, queue: [], slots: Array(6).fill(null) });
});
test("linked queue clears both references after final removal", () => {
  expect(queuePatternFrames("linked-queue").at(-1)).toMatchObject({ head: null, tail: null, queue: [] });
  expect(queuePatternFrames("linked-queue", true).some(f => f.note.includes("unreachable"))).toBe(true);
});
test("two stacks preserve FIFO only when transferring at the correct time", () => {
  const removed = (variant: boolean) => queuePatternFrames("two-stacks", variant).filter(f => f.note.startsWith("Pop ")).map(f => f.result);
  expect(removed(false)).toEqual(expectedFifo);
  expect(removed(true)).not.toEqual(expectedFifo);
});
test("recent counter retains the inclusive lower boundary", () => {
  expect(queuePatternFrames("recent").filter(f => f.note.startsWith("Return ")).map(f => f.result)).toEqual(recentCounts);
  expect(queuePatternFrames("recent", true).at(-1)?.result).toBe("1");
});
test.each(averageCases)("moving average with window %i", (window, expected) => {
  expect(queuePatternFrames("average", false, window).at(-1)?.result).toBe(expected);
});
test("invalid moving-average window is rejected", () => {
  expect(() => queuePatternFrames("average", false, 0)).toThrow(RangeError);
});
test("deque supports both ends", () => {
  expect(queuePatternFrames("deque").at(-1)).toMatchObject({ result: "C", queue: ["A","E"] });
});
