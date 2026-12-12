import { assert, test } from "vitest";
import { directedGraph } from "./fixtures.js";
import { adjacencyList, adjacencyMatrix, lessonGraph } from "../../../src/components/GraphRepresentationSimulator/GraphModel.ts";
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
