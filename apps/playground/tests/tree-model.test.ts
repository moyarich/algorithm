import { assert, test } from "vitest";
import { sparseTree, skewedTree, duplicateTree, test as treeTest } from "./fixtures/trees.js";
import { fromLevelOrder, treeRows } from "../src/components/TraversalSimulator/TreeModel.ts";

test("empty trees",()=>{
  assert.equal(fromLevelOrder([]),null);
  assert.equal(fromLevelOrder([null]),null);
  assert.deepEqual(treeRows(null),[]);
});
test("sparse level order preserves child positions",()=>{
  const root=fromLevelOrder(sparseTree)!;
  assert.equal(root.right?.left,null);
  assert.equal(root.right?.right?.value,6);
  assert.equal(root.left?.right?.value,5);
  assert.equal(treeRows(root).length,6);
});
test("compact level order does not allocate children beneath absent nodes",()=>{
  const root=fromLevelOrder(skewedTree)!;
  assert.equal(root.left,null);
  assert.equal(root.right?.right?.value,3);
});
test("duplicate values retain separate node identities",()=>{
  const rows=treeRows(fromLevelOrder(duplicateTree));
  assert.equal(new Set(rows.map(row=>row.id)).size,5);
  assert.equal(rows.filter(row=>row.value===2).length,2);
});
treeTest("row snapshots do not change when references mutate",({ root })=>{
  const before=treeRows(root);
  [root.left,root.right]=[root.right,root.left];
  assert.equal(before[0].left,1);
  assert.equal(treeRows(root)[0].left,2);
});
