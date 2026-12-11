import { expect, test } from "vitest";
import { bstFrames } from "../../../src/components/TraversalSimulator/BstFrames.js";
import { bstSorted, bstRanks, deletionCases } from "./fixtures.js";

test("inorder traversal is sorted", () => {
  expect(bstFrames("inorder").at(-1)?.output).toEqual(bstSorted);
});
test("search handles present and missing values", () => {
  expect(bstFrames("search",0,7).at(-1)?.result).toBe("Found 7");
  expect(bstFrames("search",0,99).at(-1)?.result).toBe("Not found");
});
test("ancestor bounds catch violations missed by local comparisons", () => {
  expect(bstFrames("local",1).at(-1)?.result).toBe("true");
  expect(bstFrames("bounds",1).at(-1)?.result).toBe("false");
  expect(bstFrames("validate-inorder",1).at(-1)?.result).toBe("false");
});
test("strict ordering rejects duplicates", () => {
  expect(bstFrames("bounds",2).at(-1)?.result).toBe("false");
  expect(bstFrames("validate-inorder",2).at(-1)?.result).toBe("false");
  expect(bstFrames("insert",0,7).at(-1)?.nodes).toHaveLength(9);
});
test("sorted insertion creates a taller tree", () => {
  expect(bstFrames("insert",1).at(-1)?.height).toBe(4);
  expect(bstFrames("insert",2).at(-1)?.height).toBe(9);
});
test.each(bstRanks)("rank $rank returns $value", ({rank,value}) => {
  expect(bstFrames("kth",0,7,rank).at(-1)?.result).toBe(String(value));
  expect(bstFrames("rank",0,7,rank).at(-1)?.result).toBe(String(value));
});
test.each(deletionCases)("deleting %i preserves strict ordering and reachability", target => {
  const final = bstFrames("delete",0,target).at(-1)!;
  const nodes = new Map(final.nodes.map(node => [node.id,node]));
  const children = new Set(final.nodes.flatMap(node => [node.left,node.right]));
  const root = final.nodes.find(node => !children.has(node.id));
  const seen = new Set<number>();
  const inorder = (id: number|null): number[] => {
    if (id === null) return [];
    expect(seen.has(id)).toBe(false);
    seen.add(id);
    const node = nodes.get(id)!;
    return [...inorder(node.left),node.value,...inorder(node.right)];
  };
  expect(inorder(root?.id ?? null)).toEqual(bstSorted.filter(v => v !== target));
  expect(seen.size).toBe(nodes.size);
});
test("lowest common ancestor requires both targets", () => {
  expect(bstFrames("lca",0,7,3,4,7).at(-1)?.result).toBe("Lowest common ancestor: 6");
  expect(bstFrames("lca",0,7,3,4,99).at(-1)?.result).toBe("Not found");
});
