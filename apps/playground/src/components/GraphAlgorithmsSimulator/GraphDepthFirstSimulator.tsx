import { DiagramNode } from "../TracePlayer/DiagramNode.js";
import { DiagramArrow, DiagramEdge } from "../TracePlayer/DiagramEdge.js";
import type { Point } from "../TracePlayer/DiagramEdgeGeometry.js";
import { useId, useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { depthFirstFrames, type Graph, type Frame, type DepthFirstMode } from "./GraphDepthFirstFrames.js";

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

function GraphDiagram({graph,frame,isDirected}: {graph:Graph;frame:Frame;isDirected:boolean}) {
  const marker = useId();
  const points: Point[] = Array.from({length:graph.size}, (_,i) => {
    const angle = -Math.PI/2 + 2*Math.PI*i/graph.size;
    return [150+90*Math.cos(angle),110+80*Math.sin(angle)];
  });
  return <svg viewBox="0 0 300 220" role="img" aria-label={isDirected?"Directed graph":"Undirected graph"} className="simulator-diagram simulator-diagram-compact">
    <DiagramArrow id={marker}/>
    {graph.edges.map(([a,b],i) => {
      const selected = !!frame.edge && ((frame.edge[0]===a && frame.edge[1]===b)||(!isDirected && frame.edge[0]===b && frame.edge[1]===a));
      const reverse = isDirected && graph.edges.some(([s,t]) => s===b && t===a);
      return <DiagramEdge key={i} from={points[a]} to={points[b]} radius={17} marker={isDirected?marker:undefined} offset={reverse?6:0} active={selected}/>;
    })}
    {points.map(([x,y],i)=><DiagramNode key={i} x={x} y={y} radius={17} label={i} fontSize={13} active={frame.states[i]==="ACTIVE"} emphasized={frame.states[i]==="ACTIVE"} visited={frame.states[i]!=="UNSEEN"}/>)}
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
