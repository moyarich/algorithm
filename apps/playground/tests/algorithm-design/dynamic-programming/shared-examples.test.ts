import { assert, test } from "vitest";
import { coinExamples, rewardExamples, stairExample } from "../../../src/components/DesignSimulator/DpExamples.js";
import { memoFrames } from "../../../src/components/DesignSimulator/MemoDecisions.js";
import { tabulationFrames } from "../../../src/components/DesignSimulator/TabulationDecisions.js";

test("shared staircase example agrees across all evaluation strategies", () => {
  assert.equal(memoFrames({mode:"stairs",n:stairExample,values:[],memo:true}).at(-1)?.result,5);
  for (const strategy of ["full","rolling"] as const)
    assert.equal(tabulationFrames("stairs",[],stairExample,strategy).at(-1)?.result,5);
});
test("shared coin examples agree between top-down and bottom-up", () => {
  for (const {n,values} of coinExamples)
    assert.equal(memoFrames({mode:"coins",n,values,memo:true}).at(-1)?.result,tabulationFrames("coins",values,n).at(-1)?.result);
});
test("shared reward examples agree across evaluation strategies", () => {
  for (const values of rewardExamples) {
    const expected=memoFrames({mode:"robber",n:0,values,memo:true}).at(-1)?.result;
    for (const strategy of ["full","rolling","suffix"] as const)
      assert.equal(tabulationFrames("robber",values,0,strategy).at(-1)?.result,expected);
  }
});
