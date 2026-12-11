import { test as base } from "vitest";
import { fromLevelOrder, type TreeNode } from "../../../src/components/TraversalSimulator/TreeModel.ts";
export const sparseTree = [1, 2, 3, 4, 5, null, 6] as const;
export const skewedTree = [1, null, 2, null, 3] as const;
export const duplicateTree = [1, 2, 2, 3, 3] as const;
export const test = base.extend<{ root: TreeNode }>({
  root: async ({}, use) => {
    await use(fromLevelOrder([1, 2, 3])!);
  },
});

export const levelTree = [3, 9, 20, null, null, 15, 7] as const;
export const traversalCases = [
  ["preorder", [1, 2, 4, 5, 3, 6]],
  ["inorder", [4, 2, 5, 1, 3, 6]],
  ["postorder", [4, 5, 2, 6, 3, 1]],
] as const;

export const bstSorted = [1,3,4,6,7,8,10,13,14];
export const bstRanks = bstSorted.map((value,i) => ({ rank: i+1, value }));
export const deletionCases = [1, 3, 10, 8, 99];

export const pathSumTree = [5,4,8,11,null,13,4,7,2,null,null,5,1] as const;
export const matchingPaths = [[5,4,11,2],[5,8,4,5]];
export const comparisonCases = [
  {a:[1,2,3],b:[1,2,3],mirror:false,expected:true},
  {a:[1,2,null],b:[1,null,2],mirror:false,expected:false},
  {a:[1,2,null],b:[1,null,2],mirror:true,expected:true},
  {a:[1,2],b:[1,3],mirror:false,expected:false},
  {a:[],b:[],mirror:false,expected:true},
  {a:[1],b:[],mirror:false,expected:false},
];
