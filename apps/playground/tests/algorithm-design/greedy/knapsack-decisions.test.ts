import { assert, test } from "vitest";
import { knapsackItems } from "./fixtures.js";
import { knapsackFrames } from "../../../src/components/DesignSimulator/KnapsackDecisions.ts";
test("fractional optimum differs from whole-item greedy and DP",()=>{
 const items=knapsackItems;
 assert.equal(knapsackFrames(items,50,"fractional").at(-1)?.result,240);
 assert.equal(knapsackFrames(items,50,"whole-greedy").at(-1)?.result,160);
 assert.equal(knapsackFrames(items,50,"whole-dp").at(-1)?.result,220);
});
