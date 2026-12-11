import { assert, test } from "vitest";
import { subsetValues } from "./fixtures/algorithms.js";
import { searchFrames } from "../src/components/DesignSimulator/SearchDecisions.ts";
const final=(...args:Parameters<typeof searchFrames>)=>searchFrames(...args).at(-1)!;
test("subset strategies enumerate identical subsets",()=>{
 const a=final(subsetValues,"subsets-binary"),b=final(subsetValues,"subsets-loop");
 assert.equal(a.result,8);assert.deepEqual(a.answers.map(v=>JSON.stringify(v)).sort(),b.answers.map(v=>JSON.stringify(v)).sort());
});
test("permutations restore state and expose missing undo",()=>{
 assert.equal(final(subsetValues,"permutations").result,6);
 assert.equal(final(subsetValues,"swap").result,6);
 assert.equal(final(subsetValues,"permutations",2,7,true).result,1);
});
test("combinations select distinct increasing indices",()=>assert.equal(final([1,2,3,4],"combinations",2).result,6));
test("combination sum permits reuse",()=>assert.deepEqual(final([2,3,6,7],"combination-sum",2,7).answers,[[2,2,3],[7]]));
test("empty subset is valid",()=>assert.deepEqual(final([],"subsets-loop").answers,[[]]));
