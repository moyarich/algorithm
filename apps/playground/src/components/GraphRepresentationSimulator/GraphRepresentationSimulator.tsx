import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { adjacencyList, adjacencyMatrix, lessonGraph, vertexName, type Graph, type GraphEdge } from "./GraphModel.js";
import { GraphDiagram } from "./GraphDiagram.js";

type Mode="inspect"|"edge-list"|"adjacency"|"matrix"|"build-list"|"build-matrix"|"directed"|"weighted"|"query";
type Frame={note:string;edges:GraphEdge[];active:number[];reads:number;found:number[]};
export function representationFrames(graph:Graph,mode:Mode,vertex:number):Frame[]{
  const frames:Frame[]=[],edges:GraphEdge[]=[],found:number[]=[];
  let reads=0;
  const record=(note:string,active:number[]=[])=>frames.push({note,edges:[...edges],active,reads,found:[...found]});
  if(mode==="build-list"||mode==="build-matrix"){
    record("Initialize all vertices, including isolated vertices");
    for(const edge of graph.edges){edges.push(edge);const [a,b]=edge;record("Record "+vertexName(a)+(graph.directed?" → ":" ↔ ")+vertexName(b),[a,b]);}
  }else{edges.push(...graph.edges);record("Ready",[vertex]);}
  if(mode==="edge-list"){
    for(const [a,b] of graph.edges){reads++;if(a===vertex)found.push(b);else if(!graph.directed&&b===vertex)found.push(a);record("Inspect edge "+vertexName(a)+"–"+vertexName(b),[a,b]);}
  }else if(mode==="matrix"||mode==="build-matrix"){
    const matrix=adjacencyMatrix(graph);
    for(let i=0;i<graph.size;i++){reads++;if(matrix[vertex][i])found.push(i);record("Read cell "+vertexName(vertex)+", "+vertexName(i),[vertex,i]);}
  }else{
    for(const neighbor of adjacencyList(graph)[vertex]){reads++;found.push(neighbor.vertex);record("Read neighbor "+vertexName(neighbor.vertex),[vertex,neighbor.vertex]);}
  }
  record("Neighbors: "+found.map(vertexName).join(", "),[vertex,...found]);return frames;
}
export function GraphRepresentationSimulator({mode="inspect"}:{mode?:Mode}){
  const [directed,setDirected]=useState(mode==="directed"),[vertex,setVertex]=useState(3);
  const [weighted,setWeighted]=useState(mode==="weighted");
  const graph:Graph={...lessonGraph,directed};
  const neighbors=adjacencyList(graph);
  const [path,setPath]=useState<number[]>([0]),[feedback,setFeedback]=useState("");
  if(mode==="weighted"){
    const cost=path.slice(1).reduce((sum,v,i)=>sum+(neighbors[path[i]].find(n=>n.vertex===v)?.weight??0),0);
    return <section><p>Build a simple path from A to E by selecting adjacent vertices.</p><GraphDiagram graph={graph} weighted active={path} path={path} onSelect={v=>{if(path.includes(v)||!neighbors[path[path.length-1]].some(n=>n.vertex===v)){setFeedback("Choose an unvisited neighbor of the last vertex.");return;}setPath([...path,v]);setFeedback("");}}/><p>Path: {path.map(vertexName).join(" → ")} · Edges: {path.length-1} · Cost: {cost}</p><p role="status">{path[path.length-1]===4?"Reached E. Compare 3 edges at cost 6 or 14.":feedback}</p><button type="button" onClick={()=>{setPath([0]);setFeedback("");}}>Reset path</button></section>;
  }
  return <section aria-label="Graph representations">
    <label><input type="checkbox" checked={directed} onChange={e=>setDirected(e.target.checked)}/> Directed edges</label>{" "}
    <label><input type="checkbox" checked={weighted} onChange={e=>setWeighted(e.target.checked)}/> Edge weights</label>{" "}
    <label>Query vertex <select value={vertex} onChange={e=>setVertex(Number(e.target.value))}>{Array.from({length:graph.size},(_,i)=><option key={i} value={i}>{vertexName(i)}</option>)}</select></label>
    <TracePlayer key={mode+vertex+String(directed)} frames={representationFrames(graph,mode,vertex)} render={frame=>{
      const current={...graph,edges:frame.edges},rows=adjacencyList(current),matrix=adjacencyMatrix(current);
      return <><p role="status">{frame.note}</p><GraphDiagram graph={current} active={frame.active} weighted={weighted} onSelect={setVertex}/>
        <p>Vertices: {graph.size} · Edges: {frame.edges.length} · Adjacency entries: {rows.reduce((n,r)=>n+r.length,0)}</p>
        <p>Edge list: {frame.edges.map(([a,b,w])=>vertexName(a)+(directed?"→":"–")+vertexName(b)+(weighted?":"+w:"")).join(", ")||"Empty"}</p>
        <table aria-label="Adjacency list"><thead><tr><th>Vertex</th><th>Neighbors</th><th>{directed?"Out-degree":"Degree"}</th>{directed&&<th>In-degree</th>}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}><td>{vertexName(i)}</td><td>{row.map(n=>vertexName(n.vertex)+(weighted?":"+n.weight:"")).join(", ")||"—"}</td><td>{row.length}</td>{directed&&<td>{frame.edges.filter(edge=>edge[1]===i).length}</td>}</tr>)}</tbody></table>
        {(mode==="matrix"||mode==="build-matrix"||mode==="inspect")&&<table aria-label="Adjacency matrix"><thead><tr><th>From / to</th>{rows.map((_,i)=><th key={i}>{vertexName(i)}</th>)}</tr></thead><tbody>{matrix.map((row,i)=><tr key={i}><th>{vertexName(i)}</th>{row.map((value,j)=><td key={j} style={{fontWeight:i===vertex&&frame.active.includes(j)?700:400}}>{value}</td>)}</tr>)}</tbody></table>}
        <p>Entries examined: {frame.reads} · Neighbors found: {frame.found.map(vertexName).join(", ")||"None"}</p>
      </>;
    }}/>
  </section>;
}
