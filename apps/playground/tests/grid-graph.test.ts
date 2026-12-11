import assert from "node:assert/strict";
import test from "node:test";
import { gridNeighbors, gridFrames } from "../src/components/GraphRepresentationSimulator/GridGraph.ts";
test("bounds and walls filter candidates",()=>assert.deepEqual(gridNeighbors([[0,0,0],[0,1,0],[0,1,0]],[1,0],v=>v===0),[[0,0],[2,0]]));
test("same-color flood fill terminates",()=>assert.equal(gridFrames([[1,1],[1,1]],"fill",[0,0],[1,1],1).at(-1)?.result,0));
test("fill preserves input and disconnected colors",()=>{
 const grid=[[1,0,1],[1,0,1]];
 const final=gridFrames(grid,"fill",[0,0],[1,2],3).at(-1)!;
 assert.deepEqual(final.grid,[[3,0,1],[3,0,1]]);
 assert.deepEqual(grid,[[1,0,1],[1,0,1]]);
});
test("diagonal land remains separate",()=>assert.equal(gridFrames([[1,0],[0,1]],"islands").at(-1)?.result,2));
test("maze shortest path and unreachable target",()=>{
 const frame=gridFrames([[0,0],[1,0]],"maze").at(-1)!;
 assert.equal(frame.result,2);assert.deepEqual(frame.path,[[0,0],[0,1],[1,1]]);
 assert.equal(gridFrames([[0,1],[1,0]],"maze").at(-1)?.result,-1);
});
