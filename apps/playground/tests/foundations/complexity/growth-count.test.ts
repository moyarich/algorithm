import { expect, test } from "vitest";
import { growthCount } from "../../../src/components/GrowthSimulator/GrowthCount.js";
import { growthCases } from "./fixtures.js";
test.each(growthCases)("%s for n=%i m=%i gives %i",(kind,n,m,expected)=>{
  expect(growthCount(kind,n,m)).toBe(expected);
});
test("rejects invalid input sizes",()=>{
  expect(()=>growthCount("binary",0,1)).toThrow(RangeError);
  expect(()=>growthCount("product",1,1.5)).toThrow(RangeError);
});
