export const factorialCases = [[0, 1], [1, 1], [4, 24], [5, 120]] as const;
export const fibonacciCases = [[0, 0], [1, 1], [6, 8], [7, 13]] as const;
export const invalidInputs = [-1, 1.5, 13, NaN, Infinity];

export const recursiveTree = {id:"root",label:"root/",container:true,children:[{id:"a",label:"a.txt"},{id:"sub",label:"sub/",container:true,children:[{id:"b",label:"b.txt"}]}]};
export const binarySearchCases = [[0,0],[20,10],[30,15],[21,-1],[32,-1]] as const;
