import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { GraphDiagram } from "./GraphDiagram.js";
import { adjacencyList, lessonGraph, vertexName, type Graph } from "./GraphModel.js";
import { graphWalkFrames, type WalkMode } from "./GraphWalk.js";

const examples:{label:string;graph:Graph}[]=[
  {label:"Lesson graph",graph:lessonGraph},
  {label:"Cycle with short edge",graph:{size:4,directed:false,edges:[[0,2],[2,3],[3,1],[0,1]]}},
  {label:"Isolated vertices",graph:{size:5,directed:false,edges:[[0,1],[1,2]]}},
];
export function GraphWalkSimulator({mode:initialMode="bfs",initialExample=0,initialBroken=false,compare=false}:{mode?:WalkMode;initialExample?:number;initialBroken?:boolean;compare?:boolean}){
  const [mode,setMode]=useState<WalkMode>(initialMode),[example,setExample]=useState(initialExample),[start,setStart]=useState(0),[target,setTarget]=useState(4),[broken,setBroken]=useState(initialBroken),[reverse,setReverse]=useState(false);
  const graph=examples[example].graph,source=Math.min(start,graph.size-1),destination=Math.min(target,graph.size-1);
  const full=mode==="components-dfs"||mode==="components-bfs",recursive=mode==="recursive"||mode==="components-dfs";
  const modes:WalkMode[]=["recursive","iterative","bfs","components-dfs","components-bfs","distance","path"];
  return <section aria-label="Graph traversal trace">
    <label>Graph <select value={example} onChange={e=>setExample(Number(e.target.value))}>{examples.map((item,i)=><option key={i} value={i}>{item.label}</option>)}</select></label>{" "}
    {compare&&<label>Traversal <select value={mode} onChange={e=>{setMode(e.target.value as WalkMode);setBroken(false);}}>{modes.map(item=><option key={item}>{item}</option>)}</select></label>}
    {!full&&<label> Start <select value={source} onChange={e=>setStart(Number(e.target.value))}>{Array.from({length:graph.size},(_,i)=><option key={i} value={i}>{vertexName(i)}</option>)}</select></label>}
    {mode==="path"&&<label> Target <select value={destination} onChange={e=>setTarget(Number(e.target.value))}>{Array.from({length:graph.size},(_,i)=><option key={i} value={i}>{vertexName(i)}</option>)}</select></label>}
    {["recursive","iterative","bfs"].includes(mode)&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/> Omit visited check (bounded demonstration)</label>}
    {mode==="iterative"&&<label><input type="checkbox" checked={reverse} onChange={e=>setReverse(e.target.checked)}/> Push neighbors in reverse</label>}
    <TracePlayer key={[mode,example,source,destination,broken,reverse].join(":")} frames={graphWalkFrames(graph,mode,source,destination,broken,reverse)} render={frame=><>
      <p role="status">{frame.note}</p>
      <GraphDiagram graph={graph} active={frame.visited} labels={Object.fromEntries(frame.visited.map(v=>[v,full?"C"+frame.labels[v]:mode==="distance"||mode==="path"?"d="+frame.distance[v]:frame.active===v?"Current":""]))} path={frame.path}/>
      <p>{recursive?"Call stack":mode==="iterative"?"Stack (top last)":"Queue (front first)"}: {frame.frontier.map(vertexName).join(" → ")||"Empty"}</p>
      <p>Visit order: {frame.order.map(vertexName).join(" → ")||"None"}</p>
      <p>Unique visited: {frame.visited.length} · Edge examinations: {frame.edgeChecks} · Frontier size: {frame.frontier.length}</p>
      {full&&<p>Components started: {frame.component}</p>}
      <table><thead><tr><th>Vertex</th><th>Neighbors</th><th>Parent</th><th>{full?"Component":"Discovery depth"}</th></tr></thead><tbody>{adjacencyList(graph).map((row,v)=><tr key={v}><td>{vertexName(v)}</td><td>{row.map(n=>vertexName(n.vertex)).join(", ")||"—"}</td><td>{frame.parent[v]==null?"—":vertexName(frame.parent[v]!)}</td><td>{full?frame.labels[v]??"—":frame.distance[v]??"∞"}</td></tr>)}</tbody></table>
      {mode==="path"&&<p>Path: {frame.path.map(vertexName).join(" → ")||(frame.done?"Unreachable":"Not yet reconstructed")}</p>}
      {frame.truncated&&<p>Execution capped to avoid an unbounded traversal.</p>}
    </>}/>
  </section>;
}
