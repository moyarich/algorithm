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
