import { assert, test } from "vitest";
import { intervalFrames,overlaps } from "../../../src/components/DesignSimulator/IntervalDecisions.ts";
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
