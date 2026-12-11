import assert from "node:assert/strict";
import test from "node:test";
import { adjacencyList, adjacencyMatrix, lessonGraph } from "../src/components/GraphRepresentationSimulator/GraphModel.ts";
import { graphWalkFrames } from "../src/components/GraphRepresentationSimulator/GraphWalk.ts";
test("undirected adjacency preserves all vertices and doubles edges",()=>{
 const rows=adjacencyList(lessonGraph);
 assert.equal(rows.length,7);assert.equal(rows.flat().length,12);
 assert.deepEqual(rows[3].map(n=>n.vertex),[1,2,4]);
});
test("directed adjacency retains isolated vertices",()=>{
 const graph={size:3,directed:true,edges:[[0,1]] as const};
 assert.deepEqual(adjacencyMatrix(graph),[[0,1,0],[0,0,0],[0,0,0]]);
 assert.deepEqual(adjacencyList(graph)[2],[]);
});
test("recursive DFS and BFS have distinct expected orders",()=>{
 assert.deepEqual(graphWalkFrames(lessonGraph,"recursive").at(-1)?.order,[0,1,3,2,4]);
 assert.deepEqual(graphWalkFrames(lessonGraph,"bfs").at(-1)?.order,[0,1,2,3,4]);
});
test("component labels include isolated vertices",()=>{
 const graph={size:3,directed:false,edges:[[0,1]] as const};
 const f=graphWalkFrames(graph,"components-bfs").at(-1)!;
 assert.equal(f.component,2);assert.deepEqual(f.labels,{0:1,1:1,2:2});
});
test("shortest paths reconstruct and handle unreachable targets",()=>{
 assert.deepEqual(graphWalkFrames(lessonGraph,"path",0,4).at(-1)?.path,[0,1,3,4]);
 assert.deepEqual(graphWalkFrames(lessonGraph,"path",0,6).at(-1)?.path,[]);
});
test("broken traversal is bounded",()=>{
 const f=graphWalkFrames(lessonGraph,"bfs",0,4,true).at(-1)!;
 assert.equal(f.order.length,12);assert.equal(f.truncated,true);
});
