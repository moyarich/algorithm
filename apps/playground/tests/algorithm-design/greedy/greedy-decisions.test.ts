import { assert, test } from "vitest";
import { coinValues } from "./fixtures.js";
import { coinFrames,cookieFrames,jumpFrames,gasFrames } from "../../../src/components/DesignSimulator/GreedyDecisions.ts";
test("coin counterexample",()=>{
 assert.equal(coinFrames(6,coinValues,"greedy").at(-1)?.result,"3 coins");
 assert.equal(coinFrames(6,coinValues,"dp").at(-1)?.result,"2 coins");
});
test("cookie matching handles insufficient cookies",()=>assert.equal(cookieFrames([3,1,2,2],[1,3,2,1]).at(-1)?.result,"3 satisfied children"));
test("jump strategies agree",()=>{
 for(const mode of ["dp","forward","backward"] as const){
  assert.equal(jumpFrames([2,0,2,0,1],mode).at(-1)?.result,"true");
  assert.equal(jumpFrames([3,2,1,0,4],mode).at(-1)?.result,"false");
  assert.equal(jumpFrames([0],mode).at(-1)?.result,"true");
 }
});
test("gas strategies agree on unique feasible start",()=>{
 for(const mode of ["brute","greedy","prefix"] as const){
  assert.equal(gasFrames([1,2,3,4,5],[3,4,5,1,2],mode).at(-1)?.result,"3");
  assert.equal(gasFrames([2,3,4],[3,4,3],mode).at(-1)?.result,"-1");
 }
});
