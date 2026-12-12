import { expect, test } from "vitest";
import { priorityFrames } from "../../../src/components/DataStructureSimulator/PriorityQueueFrames.js";
import { priorityCases } from "./fixtures.js";
test.each(priorityCases)("$mode produces $output",({mode,k,example,output})=>{
  expect(priorityFrames(mode,k,example).at(-1)?.output).toBe(output);
});
test("closest points retain smallest squared distances",()=>{
  expect(priorityFrames("closest",2).at(-1)?.heap.map(e=>e.priority).sort((a,b)=>a-b)).toEqual([1,8]);
});
test("frequency heap retains highest counts",()=>{
  expect(priorityFrames("frequent",2).at(-1)?.heap.map(e=>e.label).sort()).toEqual(["1","2"]);
});
test("bounded modes reject zero k",()=>{
  expect(()=>priorityFrames("stream",0)).toThrow(RangeError);
});
