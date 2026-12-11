import type { Graph } from "../../../src/components/GraphRepresentationSimulator/GraphModel.ts";
export const disconnectedGraph = { size: 3, directed: false, edges: [[0, 1]] } as const satisfies Graph;
export const directedGraph = { ...disconnectedGraph, directed: true } as const satisfies Graph;
export const expectedDfs = [0, 1, 3, 2, 4];
export const expectedBfs = [0, 1, 2, 3, 4];
export const expectedShortestPath = [0, 1, 3, 4];
