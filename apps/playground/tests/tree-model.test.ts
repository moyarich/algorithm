import assert from "node:assert/strict";
import test from "node:test";
import { fromLevelOrder, treeRows } from "../src/components/TraversalSimulator/TreeModel.ts";

test("empty trees",()=>{
  assert.equal(fromLevelOrder([]),null);
  assert.equal(fromLevelOrder([null]),null);
  assert.deepEqual(treeRows(null),[]);
});
test("sparse level order preserves child positions",()=>{
  const root=fromLevelOrder([1,2,3,4,5,null,6])!;
  assert.equal(root.right?.left,null);
  assert.equal(root.right?.right?.value,6);
  assert.equal(root.left?.right?.value,5);
  assert.equal(treeRows(root).length,6);
});
test("compact level order does not allocate children beneath absent nodes",()=>{
  const root=fromLevelOrder([1,null,2,null,3])!;
  assert.equal(root.left,null);
  assert.equal(root.right?.right?.value,3);
});
test("duplicate values retain separate node identities",()=>{
  const rows=treeRows(fromLevelOrder([1,2,2,3,3]));
  assert.equal(new Set(rows.map(row=>row.id)).size,5);
  assert.equal(rows.filter(row=>row.value===2).length,2);
});
test("row snapshots do not change when references mutate",()=>{
  const root=fromLevelOrder([1,2,3])!;
  const before=treeRows(root);
  [root.left,root.right]=[root.right,root.left];
  assert.equal(before[0].left,1);
  assert.equal(treeRows(root)[0].left,2);
});
