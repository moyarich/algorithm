import { expect, test } from "vitest";
import { recursiveTreeFrames } from "../../../src/components/RecursionExamples/RecursiveTreeFrames.js";
import { recursiveTree } from "./fixtures.js";
test("folder traversal returns complete paths",()=>{
  expect(recursiveTreeFrames(recursiveTree,"folders").at(-1)?.output).toEqual(["root/a.txt","root/sub/b.txt"]);
});
test("count excludes container nodes",()=>{
  expect(recursiveTreeFrames(recursiveTree,"count-comments").at(-1)).toMatchObject({count:2,calls:4,peak:3,stack:[]});
});
test("snapshots do not share mutable call-local collections",()=>{
  const frames=recursiveTreeFrames(recursiveTree,"folders");
  expect(frames[1].stack[0].values).toEqual([]);
  expect(frames.at(-1)?.visited).toEqual(["root","a","sub","b"]);
});
