import { expect, test } from "vitest";
import { pointerFrames } from "../../../src/components/LinkedListOperations/PointerFrames.js";
import { inspectChain } from "../../../src/components/LinkedListOperations/ListModel.js";
import { playlistValues, palindromeCases } from "./fixtures.js";

const final = (...args: Parameters<typeof pointerFrames>) => pointerFrames(...args).at(-1)!;
const values = (frame: ReturnType<typeof final>) => inspectChain(frame.nodes,frame.head).values;
test("append preserves nodes and inserts at the tail",()=> {
  expect(values(final("append",playlistValues,""))).toEqual([...playlistValues,"Not Like Us"]);
  expect(values(final("append",[],""))).toEqual(["Not Like Us"]);
});
test("wrong insertion order creates a self-loop",()=> {
  const frame=final("insert-after",playlistValues,"",true);
  expect(inspectChain(frame.nodes,frame.head).cycle).not.toBeNull();
});
test("deletion handles head, tail and absent target",()=> {
  for(const target of ["Sunrise","Ember","Absent"]) expect(values(final("delete",playlistValues,target))).toEqual(playlistValues.filter(v=>v!==target));
});
test("remove-all handles adjacent and repeated matches",()=> {
  expect(values(final("remove-all",["x","x","y","x"],"x"))).toEqual(["y"]);
  expect(values(final("remove-all",["x","x"],"x"))).toEqual([]);
});
test("dedupe removes consecutive equal nodes",()=> {
  expect(values(final("dedupe",["a","a","b","b"],""))).toEqual(["a","b"]);
});
test("Floyd detection distinguishes cyclic and acyclic lists",()=> {
  expect(final("cycle",playlistValues,"",true).note).toContain("cycle detected");
  expect(pointerFrames("cycle",playlistValues,"").some(f=>f.note.includes("no cycle"))).toBe(true);
});
test("merge reuses original sorted chains",()=> {
  expect(values(final("merge",["1","3","5","2","4","6"],""))).toEqual(["1","2","3","4","5","6"]);
});
test.each(palindromeCases)("palindrome $values preserves links",({values:input,expected})=> {
  const frame=final("palindrome",input,"");
  expect(frame.note).toBe("Palindrome: "+expected);
  expect(values(frame)).toEqual(input);
});
test("sublist reversal reconnects both boundaries",()=> {
  expect(values(final("sublist",playlistValues,"",false,3,2))).toEqual(["Sunrise","Drift","Neon","Ember"]);
});
test("nth from end removes head or tail",()=> {
  expect(values(final("nth",playlistValues,"",false,4))).toEqual(playlistValues.slice(1));
  expect(values(final("nth",playlistValues,"",false,1))).toEqual(playlistValues.slice(0,-1));
});
test("reversal preserves snapshots; broken variant loses suffix",()=> {
  const frames=pointerFrames("reverse-bug",playlistValues,"");
  expect(values(frames[0])).toEqual(playlistValues);
  expect(values(frames.at(-1)!)).toEqual([...playlistValues].reverse());
  expect(values(final("reverse-bug",playlistValues,"",true))).toEqual(["Sunrise"]);
});
