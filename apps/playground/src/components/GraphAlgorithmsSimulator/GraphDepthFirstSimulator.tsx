import { useId, useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Edge = readonly [number, number];
type Graph = { label: string; size: number; edges: Edge[] };
export type DepthFirstMode = "undirected-cycle" | "directed-cycle" | "dfs-topological";
type State = "UNSEEN" | "ACTIVE" | "DONE" | "VISITED";
type Frame = {
  states: State[];
  stack: Edge[];
  finish: number[];
  note: string;
  edge?: Edge;
  current?: Edge;
  cycle?: boolean;
  order?: number[];
};
const undirected: Graph[] = [
  { label: "Triangle", size: 3, edges: [[0,1],[0,2],[1,2]] },
  { label: "Single edge", size: 2, edges: [[0,1]] },
  { label: "Two acyclic components", size: 5, edges: [[0,1],[2,3]] },
  { label: "Cycle in a later component", size: 5, edges: [[0,1],[2,3],[2,4],[3,4]] },
];
const directed: Graph[] = [
  { label: "Shared dependency (diamond)", size: 4, edges: [[0,1],[0,2],[1,3],[2,3]] },
  { label: "Directed cycle", size: 4, edges: [[0,1],[0,2],[1,3],[2,3],[3,0]] },
  { label: "Cycle in a later component", size: 5, edges: [[0,1],[2,3],[3,2]] },
  { label: "Self-loop", size: 5, edges: [[0,1],[4,4]] },
  { label: "No prerequisites", size: 4, edges: [] },
];

export function depthFirstFrames(graph: Graph, mode: DepthFirstMode): Frame[] {
  const isDirected = mode !== "undirected-cycle";
  const adjacency: number[][] = Array.from({length:graph.size}, () => []);
  for (const [a,b] of graph.edges) {
    adjacency[a].push(b);
    if (!isDirected) adjacency[b].push(a);
  }
  adjacency.forEach(list => list.sort((a,b) => a-b));
  const states: State[] = Array.from({length:graph.size}, () => "UNSEEN");
  const stack: Edge[] = [];
  const finish: number[] = [];
  const frames: Frame[] = [];
  const record = (note: string, details: Partial<Pick<Frame,"edge"|"current"|"cycle"|"order">> = {}) =>
    frames.push({states:[...states],stack:[...stack],finish:[...finish],note,...details});
  record("Initialize all vertices");
  if (!isDirected) {
    for (let start=0; start<graph.size; start++) {
      if (states[start] !== "UNSEEN") continue;
      states[start] = "VISITED";
      stack.push([start,-1]);
      record("Start component at " + start);
      while (stack.length) {
        const current = stack.pop()!;
        const [node,parent] = current;
        record("Pop (" + node + ", " + parent + ")", {current});
        for (const neighbor of adjacency[node]) {
          const edge: Edge = [node,neighbor];
          if (neighbor === parent) {
            record("Skip parent edge", {edge,current});
          } else if (states[neighbor] !== "UNSEEN") {
            record("Visited non-parent neighbor: cycle found", {edge,current,cycle:true});
            return frames;
          } else {
            states[neighbor] = "VISITED";
            stack.push([neighbor,node]);
            record("Discover and push " + neighbor, {edge,current});
          }
        }
      }
    }
    record("All components checked: no cycle", {cycle:false});
    return frames;
  }
  function visit(node: number, parent: number): boolean {
    states[node] = "ACTIVE";
    stack.push([node,parent]);
    record("Enter " + node + ": ACTIVE");
    for (const neighbor of adjacency[node]) {
      const edge: Edge = [node,neighbor];
      record("Inspect " + node + " → " + neighbor + ": " + states[neighbor], {edge});
      if (states[neighbor] === "ACTIVE") {
        record("ACTIVE destination: directed cycle found", {edge,cycle:true});
        return false;
      }
      if (states[neighbor] === "UNSEEN" && !visit(neighbor,node)) return false;
    }
    states[node] = "DONE";
    finish.push(node);
    stack.pop();
    record("Finish " + node + ": DONE");
    return true;
  }
  for (let node=0; node<graph.size; node++) {
    if (states[node] === "UNSEEN" && !visit(node,-1)) return frames;
  }
  record(mode === "dfs-topological" ? "Reverse finish list" : "Every course can be completed", {
    cycle:false,
    ...(mode === "dfs-topological" ? {order:[...finish].reverse()} : {}),
  });
  return frames;
}

function GraphDiagram({graph,frame,isDirected}: {graph:Graph;frame:Frame;isDirected:boolean}) {
  const marker = useId();
  const points = Array.from({length:graph.size}, (_,i) => {
    const angle = -Math.PI/2 + 2*Math.PI*i/graph.size;
    return [150+90*Math.cos(angle),110+80*Math.sin(angle)];
  });
  return <svg viewBox="0 0 300 220" role="img" aria-label={isDirected?"Directed graph":"Undirected graph"} style={{width:"100%",maxWidth:420}}>
    <defs><marker id={marker} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="currentColor"/></marker></defs>
    {graph.edges.map(([a,b],i) => {
      const [x,y]=points[a], [u,v]=points[b];
      const selected = !!frame.edge && ((frame.edge[0]===a && frame.edge[1]===b)||(!isDirected && frame.edge[0]===b && frame.edge[1]===a));
      const reverse = isDirected && graph.edges.some(([s,t]) => s===b && t===a);
      const length=Math.hypot(u-x,v-y)||1;
      const dx=(u-x)/length,dy=(v-y)/length;
      const offset=reverse?6:0;
      const sx=x+dx*17-dy*offset,sy=y+dy*17+dx*offset;
      const ex=u-dx*20-dy*offset,ey=v-dy*20+dx*offset;
      return <path key={i} d={a===b?"M "+(x-10)+" "+(y-13)+" C "+(x-42)+" "+(y-55)+", "+(x+42)+" "+(y-55)+", "+(x+10)+" "+(y-13):"M "+sx+" "+sy+" L "+ex+" "+ey} stroke="currentColor" strokeWidth={selected?4:1.5} fill="none" markerEnd={isDirected?"url(#"+marker+")":undefined}/>;
    })}
    {points.map(([x,y],i) => <g key={i}><circle cx={x} cy={y} r={17} fill={frame.states[i]==="ACTIVE"?"var(--mf-accent,#667eea)":frame.states[i]==="UNSEEN"?"var(--mf-bg,white)":"var(--mf-soft,#aaa)"} stroke="currentColor" strokeWidth={frame.states[i]==="ACTIVE"?3:1}/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={13}>{i}</text></g>)}
  </svg>;
}

export function GraphDepthFirstSimulator({mode, initialExample=0}: {mode:DepthFirstMode;initialExample?:number}) {
  const graphs=mode==="undirected-cycle"?undirected:directed;
  const [index,setIndex]=useState(initialExample);
  const graph=graphs[index] ?? graphs[0];
  return <section aria-label="Depth-first graph simulation">
    <label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{graphs.map((g,i)=><option key={g.label} value={i}>{g.label}</option>)}</select></label>
    <TracePlayer key={mode+index} frames={depthFirstFrames(graph,mode)} render={frame=><>
      <p role="status">{frame.note}</p>
      <GraphDiagram graph={graph} frame={frame} isDirected={mode!=="undirected-cycle"}/>
      <p>Edges: {graph.edges.map(edge=>edge.join(mode==="undirected-cycle"?"–":" → ")).join(", ")||"None"}</p>
      <p>Vertex states: {frame.states.map((state,i)=>i+": "+state).join(" · ")}</p>
      <p>{mode==="undirected-cycle"?"Pending stack":"Call stack"}: {frame.stack.map(([v,p])=>mode==="undirected-cycle"?"("+v+", "+p+")":String(v)).join(" → ")||"Empty"}</p>
      {frame.current&&<p>Current (node, parent): ({frame.current.join(", ")})</p>}
      {frame.edge&&<p>Inspected edge: {frame.edge.join(mode==="undirected-cycle"?"–":" → ")}</p>}
      {mode==="dfs-topological"&&<p>Finish list: {frame.finish.join(", ")||"Empty"}</p>}
      {frame.order&&<p>Topological order: {frame.order.join(" → ")}</p>}
      {frame.cycle!==undefined&&<p>{mode==="directed-cycle"?"Can finish: "+String(!frame.cycle):mode==="dfs-topological"&&frame.cycle?"No valid topological order":"Cycle: "+String(frame.cycle)}</p>}
    </>}/>
  </section>;
}
