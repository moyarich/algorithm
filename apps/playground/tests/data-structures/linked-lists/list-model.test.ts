import { expect, test } from "vitest";
import { createListNodes, inspectChain } from "../../../src/components/LinkedListOperations/ListModel.js";
import { carriageValues } from "./fixtures.js";

test("construction preserves identity and order", () => {
  expect(inspectChain(createListNodes(carriageValues),0)).toEqual({ids:[0,1,2,3],values:[...carriageValues],cycle:null});
});
test("cycle inspection terminates at repeated identity", () => {
  const nodes = createListNodes(carriageValues);
  nodes[3].next=1;
  expect(inspectChain(nodes,0).cycle).toBe(1);
});
test("empty and invalid references are distinguished", () => {
  expect(inspectChain([],null).ids).toEqual([]);
  expect(()=>inspectChain([],0)).toThrow(RangeError);
});
