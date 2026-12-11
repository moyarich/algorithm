import assert from "node:assert/strict";
import test from "node:test";
import { coinFrames,cookieFrames,jumpFrames,gasFrames } from "../src/components/DesignSimulator/GreedyDecisions.ts";
import { knapsackFrames } from "../src/components/DesignSimulator/KnapsackDecisions.ts";
import { intervalFrames,overlaps } from "../src/components/DesignSimulator/IntervalDecisions.ts";
test("coin counterexample",()=>{
 assert.equal(coinFrames(6,[1,3,4],"greedy").at(-1)?.result,"3 coins");
 assert.equal(coinFrames(6,[1,3,4],"dp").at(-1)?.result,"2 coins");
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
test("fractional optimum differs from whole-item greedy and DP",()=>{
 const items=[{name:"A",weight:10,value:60},{name:"B",weight:20,value:100},{name:"C",weight:30,value:120}];
 assert.equal(knapsackFrames(items,50,"fractional").at(-1)?.result,240);
 assert.equal(knapsackFrames(items,50,"whole-greedy").at(-1)?.result,160);
 assert.equal(knapsackFrames(items,50,"whole-dp").at(-1)?.result,220);
});
test("touching endpoints differ by interval model",()=>{
 assert.equal(overlaps([1,2],[2,3]),false);assert.equal(overlaps([1,2],[2,3],true),true);
 const ranges=[[1,2],[2,3],[3,4],[4,5]] as const;
 assert.equal(intervalFrames(ranges,"finish").at(-1)?.kept.length,4);
 assert.equal(intervalFrames(ranges,"arrows").at(-1)?.points.length,2);
});
test("meeting room methods agree",()=>{
 const ranges=[[1,5],[8,10],[2,6],[5,9],[3,4],[9,12]] as const;
 for(const mode of ["heap","sweep","count"] as const)assert.equal(intervalFrames(ranges,mode).at(-1)?.result,"3 rooms");
});
test("earliest finish and replacement match exhaustive optimum",()=>{
 const ranges=[[1,10],[2,3],[4,5]] as const;
 for(const mode of ["finish","replace","dp","exhaustive"] as const)assert.equal(intervalFrames(ranges,mode).at(-1)?.kept.length,2);
 assert.equal(intervalFrames(ranges,"start").at(-1)?.kept.length,1);
});
