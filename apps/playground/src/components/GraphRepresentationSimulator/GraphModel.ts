export type GraphEdge = readonly [from:number,to:number,weight?:number];
export type Graph = { size:number; edges:readonly GraphEdge[]; directed:boolean };
export type Neighbor = {vertex:number;weight:number};
export const lessonGraph:Graph={size:7,edges:[[0,1,5],[0,2,2],[1,3,6],[2,3,1],[3,4,3],[5,6,1]],directed:false};
export const vertexName=(index:number)=>String.fromCharCode(65+index);
export function adjacencyList(graph:Graph):Neighbor[][]{
  const rows:Neighbor[][]=Array.from({length:graph.size},()=>[]);
  for(const [from,to,weight=1] of graph.edges){
    rows[from].push({vertex:to,weight});
    if(!graph.directed)rows[to].push({vertex:from,weight});
  }
  return rows;
}
export function adjacencyMatrix(graph:Graph):number[][]{
  const matrix=Array.from({length:graph.size},()=>Array<number>(graph.size).fill(0));
  for(const [from,to] of graph.edges){
    matrix[from][to]=1;
    if(!graph.directed)matrix[to][from]=1;
  }
  return matrix;
}
