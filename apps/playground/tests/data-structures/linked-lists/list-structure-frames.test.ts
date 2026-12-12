import { expect, test } from "vitest";
import { reorderFrames, referenceFrames, navigationFrames } from "../../../src/components/LinkedListOperations/ListStructureFrames.js";
import { inspectChain } from "../../../src/components/LinkedListOperations/ListModel.js";
import { playlistValues, reorderCases } from "./fixtures.js";

test.each(reorderCases)("move $from to $to agrees across representations",({from,to})=> {
  const expected=[...playlistValues];const [held]=expected.splice(from,1);expected.splice(to,0,held);
  const array=reorderFrames(playlistValues,from,to,false).at(-1)!;
  const linked=reorderFrames(playlistValues,from,to,true).at(-1)!;
  expect(array.slots).toEqual(expected);
  expect(inspectChain(linked.nodes,linked.refs.head).values).toEqual(expected);
  expect(linked.writes).toBe(3);
});
test("alias mutation differs from rebinding",()=> {
  const mutated=referenceFrames("alias",false).at(-1)!;
  const rebound=referenceFrames("alias",true).at(-1)!;
  expect(mutated.refs.x).toBe(mutated.refs.y);
  expect(mutated.nodes[0].value).toBe("Neon");
  expect(rebound.refs.x).not.toBe(rebound.refs.y);
  expect(rebound.nodes[0].value).toBe("Sunrise");
});
test("doubly linked deletion reconnects both neighbors",()=> {
  const frame=navigationFrames("doubly","delete").at(-1)!;
  expect(frame.nodes[0].next).toBe(2);
  expect(frame.nodes[2].prev).toBe(0);
});
test("circular traversal returns to its starting identity",()=> {
  const frame=navigationFrames("circular","").at(-1)!;
  expect(frame.refs.cur).toBe(0);
  expect(inspectChain(frame.nodes,frame.refs.head).cycle).toBe(0);
});
