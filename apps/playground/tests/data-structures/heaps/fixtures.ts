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

export const priorityCases = [
  {mode:"merge",k:2,example:0,output:"[1, 1, 2, 3, 4, 4, 5, 6]"},
  {mode:"merge",k:2,example:1,output:"[1, 2]"},
  {mode:"merge",k:2,example:2,output:"[]"},
  {mode:"rooms",k:2,example:0,output:"2"},
  {mode:"rooms",k:2,example:1,output:"1"},
  {mode:"rooms",k:2,example:2,output:"0"},
  {mode:"lazy",k:2,example:0,output:"B:3, D:4"},
  {mode:"priority",k:2,example:0,output:"Ben → Dev → Cyd → Ana"},
  {mode:"negate",k:2,example:0,output:"5, 4, 3, 1, 1"},
  {mode:"stones",k:2,example:0,output:"1"},
  {mode:"kth-max",k:2,example:0,output:"5"},
  {mode:"kth-min",k:2,example:0,output:"5"},
  {mode:"stream",k:3,example:0,output:"8"},
  {mode:"scoreboard",k:3,example:0,output:"7"},
] as const;
