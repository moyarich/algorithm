type Edge = readonly [number, number];
export type Graph = { label: string; size: number; edges: readonly Edge[] };
type Frame = { indegree: number[]; queue: number[]; order: number[]; note: string; edge?: Edge; result?: number[] };
export function kahnFrames(graph: Graph): Frame[] {
  if (!Number.isInteger(graph.size) || graph.size < 0) throw new RangeError("Invalid graph size");
  if (graph.edges.some(([a,b]) => !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= graph.size || b >= graph.size)) throw new RangeError("Invalid graph endpoint");
  const adjacency: number[][] = Array.from({length:graph.size},()=>[]);
  const indegree = Array<number>(graph.size).fill(0);
  const queue: number[] = [], order: number[] = [];
  const frames: Frame[] = [];
  const record = (note:string, edge?:Edge, result?:number[]) => frames.push({indegree:[...indegree],queue:[...queue],order:[...order],note,edge,result});
  for(const [a,b] of graph.edges) {
    adjacency[a].push(b);
    indegree[b]++;
  }
  for(const list of adjacency) list.sort((a,b)=>a-b);
  for(let v=0;v<graph.size;v++) if(indegree[v]===0) queue.push(v);
  record("Initialize indegrees and ready queue");
  while(queue.length) {
    const v=queue.shift()!;
    order.push(v);
    record("Process ready vertex "+v);
    for(const next of adjacency[v]) {
      indegree[next]--;
      if(indegree[next]===0) {
        queue.push(next);
        record("Release vertex "+next,[v,next]);
      } else record("Vertex "+next+" still has "+indegree[next]+" prerequisites",[v,next]);
    }
  }
  const complete=order.length===graph.size;
  record(complete?"All vertices processed":"Queue empty: a cycle blocks completion",undefined,complete?[...order]:[]);
  return frames;
}

