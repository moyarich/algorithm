import { assert, test } from "vitest";
import { disconnectedGraph, directedGraph, expectedDfs, expectedBfs, expectedShortestPath } from "./fixtures/graphs.js";
import { adjacencyList, adjacencyMatrix, lessonGraph } from "../src/components/GraphRepresentationSimulator/GraphModel.ts";
import { graphWalkFrames } from "../src/components/GraphRepresentationSimulator/GraphWalk.ts";
test("undirected adjacency preserves all vertices and doubles edges",()=>{
 const rows=adjacencyList(lessonGraph);
 assert.equal(rows.length,7);assert.equal(rows.flat().length,12);
 assert.deepEqual(rows[3].map(n=>n.vertex),[1,2,4]);
});
test("directed adjacency retains isolated vertices",()=>{
 const graph=directedGraph;
 assert.deepEqual(adjacencyMatrix(graph),[[0,1,0],[0,0,0],[0,0,0]]);
 assert.deepEqual(adjacencyList(graph)[2],[]);
});
test("recursive DFS and BFS have distinct expected orders",()=>{
 assert.deepEqual(graphWalkFrames(lessonGraph,"recursive").at(-1)?.order,expectedDfs);
 assert.deepEqual(graphWalkFrames(lessonGraph,"bfs").at(-1)?.order,expectedBfs);
});
test("component labels include isolated vertices",()=>{
 const graph=disconnectedGraph;
 const f=graphWalkFrames(graph,"components-bfs").at(-1)!;
 assert.equal(f.component,2);assert.deepEqual(f.labels,{0:1,1:1,2:2});
});
test("shortest paths reconstruct and handle unreachable targets",()=>{
 assert.deepEqual(graphWalkFrames(lessonGraph,"path",0,4).at(-1)?.path,expectedShortestPath);
 assert.deepEqual(graphWalkFrames(lessonGraph,"path",0,6).at(-1)?.path,[]);
});
test("broken traversal is bounded",()=>{
 const f=graphWalkFrames(lessonGraph,"bfs",0,4,true).at(-1)!;
 assert.equal(f.order.length,12);assert.equal(f.truncated,true);
});
