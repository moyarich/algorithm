export const disconnectedColors = [[1, 0, 1], [1, 0, 1]] as const;
export const paintedColors = [[3, 0, 1], [3, 0, 1]];
export const reachableMaze = [[0, 0], [1, 0]] as const;
export const blockedMaze = [[0, 1], [1, 0]] as const;
export const expectedMazePath = [[0, 0], [0, 1], [1, 1]];
export const minimumCostGrid = [[1, 3, 1], [1, 5, 1], [4, 2, 1]] as const;

export const spreadCases = [
  { grid: [[2,1,1,0],[1,1,0,1],[0,1,1,2]], result: 2 },
  { grid: [[2,0,1]], result: -1 },
  { grid: [[1]], result: -1 },
  { grid: [[0,2]], result: 0 },
  { grid: [], result: 0 },
] as const;

export const shortestGridCases = [
  {grid:[[0,0],[1,0]],distance:2},
  {grid:[[0,1],[1,0]],distance:-1},
  {grid:[[0]],distance:0},
  {grid:[[1]],distance:-1},
  {grid:[],distance:-1},
] as const;
