import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { GraphDepthFirstSimulator, type DepthFirstMode } from "./GraphDepthFirstSimulator.js";

import { WeightedGraphSimulator } from "./WeightedGraphSimulator.js";

import { KahnSimulator } from "./KahnSimulator.js";

type Mode = "kahn" | "spread" | "union-find" | "dijkstra" | "priority-queue" | DepthFirstMode;
type SpreadFrame = { grid: number[][]; minute: number; fresh: number; note: string };
const grids = [
  { label: "Two sources", grid: [[2,1,1,0],[1,1,0,1],[0,1,1,2]] },
  { label: "Blocked", grid: [[2,0,1]] },
  { label: "No source", grid: [[1]] },
  { label: "No fresh oranges", grid: [[0,2]] },
];
export function spreadFrames(input: number[][]): SpreadFrame[] {
  const grid = input.map(row => [...row]);
  let queue: [number, number][] = [];
  let fresh = 0, minute = 0;
  const frames: SpreadFrame[] = [];
  const record = (note: string) => frames.push({ grid: grid.map(row => [...row]), minute, fresh, note });
  grid.forEach((row,r) => row.forEach((value,c) => {
    if (value === 2) queue.push([r,c]);
    if (value === 1) fresh++;
  }));
  record("Initial scan: enqueue every source");
  while (fresh > 0 && queue.length) {
    const next: [number, number][] = [];
    minute++;
    for (const [r,c] of queue) {
      for (const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nr = r+dr, nc = c+dc;
        if (grid[nr]?.[nc] !== 1) continue;
        grid[nr][nc] = 2;
        fresh--;
        next.push([nr,nc]);
        record("Discover (" + nr + ", " + nc + ")");
      }
    }
    queue = next;
  }
  record("Result: " + (fresh ? -1 : minute));
  return frames;
}

type Edge = readonly [number, number];
type UnionFrame = { parent: number[]; rank: number[]; accepted: Edge[]; edge?: Edge; note: string };
const networks: { label: string; edges: Edge[] }[] = [
  { label: "Triangle", edges: [[1,2],[1,3],[2,3]] },
  { label: "Path halving", edges: [[1,2],[3,4],[1,3],[2,4],[1,5]] },
];
export function unionFrames(edges: Edge[]): UnionFrame[] {
  const size = Math.max(0, ...edges.flat());
  const parent = Array.from({length:size+1}, (_,i) => i);
  const rank = parent.map(() => 0);
  const accepted: Edge[] = [];
  const frames: UnionFrame[] = [];
  const record = (note: string, edge?: Edge) => frames.push({parent:[...parent],rank:[...rank],accepted:[...accepted],edge,note});
  function find(v: number, edge: Edge): number {
    while (parent[v] !== v) {
      const previous = parent[v];
      parent[v] = parent[previous];
      if (previous !== parent[v]) record("Shorten parent of " + v + " to " + parent[v], edge);
      v = parent[v];
    }
    return v;
  }
  record("Initialize singleton components");
  for (const edge of edges) {
    const [a,b] = edge;
    record("Inspect edge " + edge.join("–"), edge);
    let x = find(a,edge), y = find(b,edge);
    if (x === y) {
      record("Redundant edge: [" + edge.join(", ") + "] (shared root " + x + ")",edge);
      return frames;
    }
    if (rank[x] < rank[y]) [x,y] = [y,x];
    parent[y] = x;
    if (rank[x] === rank[y]) rank[x]++;
    accepted.push(edge);
    record("Merge roots " + x + " and " + y,edge);
  }
  record("No redundant edge");
  return frames;
}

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
