import { expect, test } from "vitest";
import { recursionExampleFrames } from "../../../src/components/RecursionExamples/RecursionExampleFrames.js";
import { factorialCases, binarySearchCases } from "./fixtures.js";

test.each(factorialCases)("factorial variants agree for %i", (n,result)=>{
  const iterative=recursionExampleFrames("iterative",n).at(-1)!;
  const recursive=recursionExampleFrames("tail",n).at(-1)!;
  const optimized=recursionExampleFrames("tail",n,true).at(-1)!;
  expect([iterative.result,recursive.result,optimized.result]).toEqual([result,result,result]);
  expect(recursive.peak).toBe(n+1);
  expect(optimized.peak).toBe(1);
});
test("index recursion avoids slice copying",()=>{
  const slice=recursionExampleFrames("slice",0).at(-1)!;
  const index=recursionExampleFrames("index",0).at(-1)!;
  expect(slice.result).toBe(53);
  expect(index.result).toBe(53);
  expect(slice.copied).toBe(6);
  expect(index.copied).toBe(0);
});
test.each(binarySearchCases)("binary search for %i returns %i",(n,result)=>{
  expect(recursionExampleFrames("binary",n).at(-1)?.result).toBe(result);
});
test("ordinary nested calls resume the caller",()=>{
  expect(recursionExampleFrames("ordinary",0).at(-1)).toMatchObject({result:108,stack:[],calls:2,peak:2});
});
test("overflow example is bounded and even input reaches base case",()=>{
  expect(recursionExampleFrames("overflow",5).at(-1)?.stack).toHaveLength(8);
  expect(recursionExampleFrames("overflow",4).at(-1)?.stack).toEqual([]);
});
test("invalid factorial inputs cannot recurse indefinitely",()=>{
  expect(()=>recursionExampleFrames("tail",-1)).toThrow(RangeError);
});
