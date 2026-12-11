import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Edge = readonly [number, number];
type Graph = { label: string; size: number; edges: Edge[] };
type Frame = { indegree: number[]; queue: number[]; order: number[]; note: string; edge?: Edge; result?: number[] };
const examples: Graph[] = [
  {label:"Diamond",size:4,edges:[[0,1],[0,2],[1,3],[2,3]]},
  {label:"Cycle and blocked dependent",size:5,edges:[[1,2],[2,1],[2,3]]},
  {label:"Independent courses",size:4,edges:[]},
  {label:"Disconnected dependencies",size:5,edges:[[0,1],[2,3]]},
];

export function kahnFrames(graph: Graph): Frame[] {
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

export function KahnSimulator({initialExample=0}:{initialExample?:number}) {
  const [index,setIndex]=useState(initialExample);
  const graph=examples[index]??examples[0];
  return <section aria-label="Kahn topological sort">
    <label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{examples.map((g,i)=><option key={g.label} value={i}>{g.label}</option>)}</select></label>
    <TracePlayer key={index} frames={kahnFrames(graph)} render={frame=><>
      <p role="status">{frame.note}</p>
      <p>Dependencies: {graph.edges.map(edge=>edge.join(" → ")).join(", ")||"None"}</p>
      <p>Ready queue: {frame.queue.join(" → ")||"Empty"}</p>
      <p>Output: {frame.order.join(" → ")||"Empty"}</p>
      {frame.edge&&<p>Remove requirement: {frame.edge.join(" → ")}</p>}
      <table aria-label="Remaining prerequisites"><thead><tr><th>Vertex</th><th>Indegree</th><th>State</th></tr></thead><tbody>{frame.indegree.map((degree,i)=><tr key={i}><td>{i}</td><td>{degree}</td><td>{frame.order.includes(i)?"Processed":frame.queue.includes(i)?"Ready":"Waiting"}</td></tr>)}</tbody></table>
      {frame.result&&<p>Result: [{frame.result.join(", ")}]</p>}
    </>}/>
  </section>;
}
