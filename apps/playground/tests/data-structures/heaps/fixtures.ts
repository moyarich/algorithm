import { test as base } from "vitest";
import { BinaryHeap } from "../../../src/components/DataStructureSimulator/BinaryHeap.ts";

export const mixedValues = [7, -2, 5, 5, 0, -2, 9] as const;
export const sortedValues = [-2, -2, 0, 5, 5, 7, 9] as const;
export const test = base.extend<{ minHeap: BinaryHeap<number> }>({
  minHeap: async ({}, use) => {
    await use(new BinaryHeap<number>((a, b) => a - b));
  },
});

export const heapTraceCases = ["push","pop","build"] as const;
