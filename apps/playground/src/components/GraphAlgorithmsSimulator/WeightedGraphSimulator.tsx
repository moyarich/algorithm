import { DiagramNode } from "../TracePlayer/DiagramNode.js";
import { DiagramArrow, DiagramEdge } from "../TracePlayer/DiagramEdge.js";
import type { Point } from "../TracePlayer/DiagramEdgeGeometry.js";
import { useId, useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { HeapTree, HeapArray } from "../DataStructureSimulator/HeapViews.js";

import { compare, pair, heapFrames, dijkstraFrames, type Proposal, type Network, type DistanceFrame } from "./WeightedGraphFrames.js";

const networks: Network[] = [
  {label:"Lesson network",size:4,edges:[[1,2,4],[1,3,1],[2,4,1],[3,2,2],[3,4,5]]},
  {label:"Unreachable vertex",size:3,edges:[[1,2,2]]},
  {label:"Single vertex",size:1,edges:[]},
  {label:"Zero-weight edges",size:3,edges:[[1,2,0],[2,3,0]]},
];
function HeapView({heap}:{heap:Proposal[]}) {
  const values=heap.map(pair);
  return <>
    <HeapArray values={values} active={heap.length?[0]:[]}/>
    <HeapTree values={values} active={heap.length?[0]:[]} label="Binary min-heap of distance proposals"/>
    <p>Removal preview: {[...heap].sort(compare).map(pair).join(" → ")||"Empty"}</p>
  </>;
}

function NetworkDiagram({network,frame}:{network:Network;frame:DistanceFrame}) {
  const id=useId();
  const points: Point[]=network.size===4?[[40,90],[150,35],[150,145],[275,90]]:Array.from({length:network.size},(_,i)=>[45+i*100,90]);
  return <svg viewBox="0 0 320 180" role="img" aria-label="Directed weighted network" className="simulator-diagram simulator-diagram-compact">
    <DiagramArrow id={id}/>
    {network.edges.map((edge,i)=>{const [a,b,w]=edge;return <DiagramEdge key={i} from={points[a-1]} to={points[b-1]} radius={16} marker={id} active={frame.edge===edge} label={w}/>;})}
    {points.map(([x,y],i)=><DiagramNode key={i} x={x} y={y} radius={16} label={i+1} active={frame.current?.[1]===i+1} visited={frame.settled.includes(i+1)}/>)}
  </svg>;
}

function Dijkstra() {
  const [index,setIndex]=useState(0);
  const network=networks[index];
  return <>
    <label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{networks.map((n,i)=><option key={n.label} value={i}>{n.label}</option>)}</select></label>
    <TracePlayer key={index} frames={dijkstraFrames(network)} render={frame=><>
      <p role="status">{frame.note}</p>
      <NetworkDiagram network={network} frame={frame}/>
      <p>Current proposal: {frame.current?pair(frame.current):"None"}</p>
      <p>Finalized: {frame.settled.join(", ")||"None"}</p>
      <table aria-label="Distance records"><thead><tr><th>Vertex</th><th>Distance</th><th>Finalized</th></tr></thead><tbody>{frame.distances.slice(1).map((distance,i)=><tr key={i}><td>{i+1}</td><td>{Number.isFinite(distance)?distance:"∞"}</td><td>{frame.settled.includes(i+1)?"Yes":"No"}</td></tr>)}</tbody></table>
      <HeapView heap={frame.heap}/>
      {frame.result!==undefined&&<p>Result: {frame.result}</p>}
    </>}/>
  </>;
}

export function WeightedGraphSimulator({mode}:{mode:"dijkstra"|"priority-queue"}) {
  if(mode==="dijkstra") return <Dijkstra/>;
  return <TracePlayer frames={heapFrames()} render={frame=><><p role="status">{frame.note}</p><HeapView heap={frame.heap}/><p>Removed: {frame.removed.map(pair).join(" → ")||"None"}</p></>}/>;
}
