import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { GraphDepthFirstSimulator } from "./GraphDepthFirstSimulator.js";
import type { DepthFirstMode } from "./GraphDepthFirstFrames.js";

import { WeightedGraphSimulator } from "./WeightedGraphSimulator.js";

import { KahnSimulator } from "./KahnSimulator.js";

type Mode = "kahn" | "spread" | "union-find" | "dijkstra" | "priority-queue" | DepthFirstMode;
import { spreadFrames } from "./SpreadFrames.js";
import { unionFrames, type Edge } from "./UnionFindFrames.js";

const grids = [
  { label: "Two sources", grid: [[2,1,1,0],[1,1,0,1],[0,1,1,2]] },
  { label: "Blocked", grid: [[2,0,1]] },
  { label: "No source", grid: [[1]] },
  { label: "No fresh oranges", grid: [[0,2]] },
];
const networks: { label: string; edges: Edge[] }[] = [
  { label: "Triangle", edges: [[1,2],[1,3],[2,3]] },
  { label: "Path halving", edges: [[1,2],[3,4],[1,3],[2,4],[1,5]] },
];
function Spread() {
  const [index,setIndex] = useState(0);
  return <>
    <label>Example <select value={index} onChange={e => setIndex(Number(e.target.value))}>{grids.map((g,i) => <option key={g.label} value={i}>{g.label}</option>)}</select></label>
    <TracePlayer key={index} frames={spreadFrames(grids[index].grid)} render={frame => <>
      <p role="status">{frame.note}</p>
      <p>Minute: {frame.minute} · Fresh: {frame.fresh}</p>
      <table aria-label="Orange grid"><tbody>{frame.grid.map((row,r) => <tr key={r}>{row.map((value,c) => <td key={c} style={{textAlign:"center",padding:8}}><span aria-label={value===0?"Empty":value===1?"Fresh":"Rotten"}>{value===0?"—":value===1?"Fresh":"Rotten"}</span></td>)}</tr>)}</tbody></table>
    </>}/>
  </>;
}

function UnionFind({initialExample=0}:{initialExample?:number}) {
  const [index,setIndex] = useState(initialExample);
  return <>
    <label>Example <select value={index} onChange={e => setIndex(Number(e.target.value))}>{networks.map((n,i) => <option key={n.label} value={i}>{n.label}</option>)}</select></label>
    <TracePlayer key={index} frames={unionFrames(networks[index].edges)} render={frame => <>
      <p role="status">{frame.note}</p>
      <p>Input edge: {frame.edge?.join("–") ?? "None"}</p>
      <p>Accepted graph edges: {frame.accepted.map(edge => edge.join("–")).join(", ") || "None"}</p>
      <table aria-label="Union-Find parent and rank"><thead><tr><th>Vertex</th><th>Parent</th><th>Rank</th></tr></thead><tbody>{frame.parent.slice(1).map((parent,i) => <tr key={i}><td>{i+1}</td><td>{parent}</td><td>{frame.rank[i+1]}</td></tr>)}</tbody></table>
    </>}/>
  </>;
}
export function GraphAlgorithmsSimulator({mode, initialExample = 0}: {mode: Mode; initialExample?: number}) {
  if (mode === "kahn") return <KahnSimulator key={initialExample} initialExample={initialExample}/>;
  if (mode === "dijkstra" || mode === "priority-queue") return <WeightedGraphSimulator key={mode} mode={mode}/>;
  if (mode === "spread") return <Spread/>;
  if (mode === "union-find") return <UnionFind key={initialExample} initialExample={initialExample}/>;
  return <GraphDepthFirstSimulator key={mode+initialExample} mode={mode} initialExample={initialExample}/>;
}
