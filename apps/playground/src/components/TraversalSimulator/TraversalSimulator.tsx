import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Edge = readonly [number, number, number?];
type Frame = { visited: number[]; active: number | null; frontier: number[]; note: string; distances?: number[] };
type Mode = "preorder" | "inorder" | "postorder" | "bfs" | "dfs" | "search" | "dijkstra" | "topological";
const treeEdges: Edge[] = [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]];
const graphEdges: Edge[] = [[0,1,4],[0,2,1],[2,1,2],[1,3,1],[2,4,5],[3,4,1],[4,5,2]];
const treePoints = [[180,24],[90,85],[270,85],[45,150],[135,150],[225,150],[315,150]];
const graphPoints = [[40,90],[125,25],[125,155],[225,25],[225,155],[320,90]];
const treeValues = [8,4,12,2,6,10,14];

export function traversalFrames(mode: Mode, tree: boolean, target = 10): Frame[] {
  const edges = tree ? treeEdges : graphEdges;
  const size = tree ? 7 : 6;
  const visited: number[] = [];
  const frames: Frame[] = [];
  const neighbors = (v: number) => edges.flatMap(([a,b]) => a === v ? [b] : !tree && mode !== "topological" && b === v ? [a] : []);
  const add = (note: string, active: number | null = null, frontier: number[] = [], distances?: number[]) => frames.push({ visited: [...visited], active, frontier: [...frontier], note, distances: distances && [...distances] });
  add("Ready");
  if (mode === "search") {
    let i = 0;
    while (i < size) {
      visited.push(i); add("Compare " + target + " with " + treeValues[i], i);
      if (treeValues[i] === target) { add("Found " + target, i); return frames; }
      i = 2 * i + (target < treeValues[i] ? 1 : 2);
    }
    add("Target not found"); return frames;
  }
  if (mode === "dijkstra") {
    const distances = Array<number>(size).fill(Infinity); distances[0] = 0;
    const pending = new Set(Array.from({length:size}, (_,i)=>i));
    add("Initialize distances", null, [0], distances);
    while (pending.size) {
      const v = [...pending].reduce((a,b)=>distances[a]<=distances[b]?a:b);
      if (!Number.isFinite(distances[v])) break;
      pending.delete(v); visited.push(v); add("Finalize distance to " + v, v, [...pending].filter(i=>Number.isFinite(distances[i])), distances);
      for (const [a,b,w=1] of edges) {
        const next = a===v?b:b===v?a:-1;
        if (pending.has(next) && distances[v]+w<distances[next]) {
          distances[next]=distances[v]+w;
          add("Relax edge to " + next, v, [...pending].filter(i=>Number.isFinite(distances[i])), distances);
        }
      }
    }
    add("Shortest distances complete", null, [], distances); return frames;
  }
  if (mode === "topological") {
    const degree = Array<number>(size).fill(0);
    edges.forEach(([,b])=>degree[b]++);
    const queue = degree.flatMap((d,i)=>d===0?[i]:[]);
    add("Queue vertices with no prerequisites", null, queue);
    while(queue.length) {
      const v=queue.shift()!; visited.push(v);
      for(const next of neighbors(v)) if(--degree[next]===0) queue.push(next);
      add("Release vertex " + v, v, queue);
    }
    add(visited.length===size?"Topological order complete":"Cycle detected"); return frames;
  }
  if (mode === "bfs") {
    const queue=[0]; const seen=new Set(queue);
    add("Enqueue root", null, queue);
    while(queue.length) {
      const v=queue.shift()!; visited.push(v);
      for(const next of neighbors(v)) if(!seen.has(next)){seen.add(next);queue.push(next);}
      add("Visit " + v + " and enqueue unseen neighbors", v, queue);
    }
  } else {
    const seen=new Set<number>(); const stack:number[]=[];
    function walk(v:number) {
      if(v>=size||seen.has(v))return;
      seen.add(v);stack.push(v);add("Enter " + v,v,stack);
      if(mode==="preorder"||mode==="dfs"){visited.push(v);add("Visit " + v,v,stack);}
      if(tree){
        walk(2*v+1);
        if(mode==="inorder"){visited.push(v);add("Visit " + v,v,stack);}
        walk(2*v+2);
      } else neighbors(v).forEach(walk);
      if(mode==="postorder"){visited.push(v);add("Visit " + v,v,stack);}
      stack.pop();add("Return from " + v,null,stack);
    }
    walk(0);
  }
  add("Traversal complete");return frames;
}

export function TraversalSimulator({ mode, tree = false }: { mode: Mode; tree?: boolean }) {
  const [target,setTarget]=useState(10);
  const points=tree?treePoints:graphPoints;
  const edges=tree?treeEdges:graphEdges;
  const label=(i:number)=>tree?treeValues[i]:i;
  return <div>
    {mode==="search"&&<label>Target <input type="number" value={target} onChange={e=>setTarget(Number(e.target.value))}/></label>}
    <TracePlayer key={mode+String(tree)+target} frames={traversalFrames(mode,tree,target)} render={frame=><>
      <p role="status">{frame.note}</p>
      <svg viewBox="0 0 360 180" role="img" aria-label={tree?"Binary tree":"Graph"} style={{width:"100%",maxWidth:560}}>
        {edges.map(([a,b,w],i)=>{
          const [x,y]=points[a], [u,v]=points[b];
          const length=Math.hypot(u-x,v-y);
          const endX=u-(u-x)*17/length,endY=v-(v-y)*17/length;
          return <g key={i}><line x1={x} y1={y} x2={endX} y2={endY} stroke="currentColor"/>
            {mode==="topological"&&<path d={`M ${endX} ${endY} l ${-(u-x)*9/length+(v-y)*4/length} ${-(v-y)*9/length-(u-x)*4/length} l ${-(v-y)*8/length} ${(u-x)*8/length} Z`} fill="currentColor"/>}
            {mode==="dijkstra"&&<text x={(x+u)/2} y={(y+v)/2-5} fill="currentColor" fontSize={11}>{w}</text>}</g>;
        })}
        {points.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r={17} fill={frame.active===i?"var(--mf-accent, #667eea)":frame.visited.includes(i)?"var(--mf-soft, #aaa)":"var(--mf-bg, white)"} stroke="currentColor" strokeWidth={frame.frontier.includes(i)?3:1}/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={12} fill="currentColor">{label(i)}</text></g>)}
      </svg>
      <p>Visited: {frame.visited.map(label).join(" → ")||"None"}</p>
      <p>Pending: {frame.frontier.map(label).join(" → ")||"None"}</p>
      {frame.distances&&<p>Distances: {frame.distances.map((d,i)=>i+": "+(Number.isFinite(d)?d:"∞")).join(" · ")}</p>}
    </>}/>
  </div>;
}
