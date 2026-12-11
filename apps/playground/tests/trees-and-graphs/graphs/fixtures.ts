import type { Graph } from "../../../src/components/GraphRepresentationSimulator/GraphModel.ts";
export const disconnectedGraph = { size: 3, directed: false, edges: [[0, 1]] } as const satisfies Graph;
export const directedGraph = { ...disconnectedGraph, directed: true } as const satisfies Graph;
export const expectedDfs = [0, 1, 3, 2, 4];
export const expectedBfs = [0, 1, 2, 3, 4];
export const expectedShortestPath = [0, 1, 3, 4];

export const weightedNetwork = { label: "Lesson network", size: 4, edges: [[1,2,4],[1,3,1],[2,4,1],[3,2,2],[3,4,5]] } as const;
export const weightedCases = [
  { network: weightedNetwork, distances: [0,3,1,4], delay: 4 },
  { network: { label: "Unreachable", size: 3, edges: [[1,2,2]] as const }, distances: [0,2,Infinity], delay: -1 },
  { network: { label: "Single vertex", size: 1, edges: [] }, distances: [0], delay: 0 },
  { network: { label: "Zero weights", size: 3, edges: [[1,2,0],[2,3,0]] as const }, distances: [0,0,0], delay: 0 },
];
export const diamond = { label: "Diamond", size: 4, edges: [[0,1],[0,2],[1,3],[2,3]] } as const;
export const blockedGraph = { label: "Cycle and dependent", size: 5, edges: [[1,2],[2,1],[2,3]] } as const;
export const topologicalCases = [
  { graph: diamond, order: [0,1,2,3] },
  { graph: { label: "Independent", size: 4, edges: [] }, order: [0,1,2,3] },
  { graph: { label: "Disconnected", size: 5, edges: [[0,1],[2,3]] as const }, order: [0,2,4,1,3] },
  { graph: { label: "Empty", size: 0, edges: [] }, order: [] },
];

export const cycleCases = [
  { label: "Triangle", size: 3, edges: [[0,1],[1,2],[2,0]] as const },
  { label: "Later cycle", size: 5, edges: [[0,1],[2,3],[3,4],[4,2]] as const },
  { label: "Self-loop", size: 1, edges: [[0,0]] as const },
];
export const unionTriangle = [[1,2],[1,3],[2,3]] as const;
export const unionHalving = [[1,2],[3,4],[1,3],[2,4]] as const;
