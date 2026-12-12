import { DiagramNode } from "../TracePlayer/DiagramNode.js";
import { DiagramArrow, DiagramEdge } from "../TracePlayer/DiagramEdge.js";
import type { Point } from "../TracePlayer/DiagramEdgeGeometry.js";
import { useId } from "react";
import { vertexName, type Graph } from "./GraphModel.js";
export function GraphDiagram({graph,active=[],onSelect,weighted=false,labels={},path=[]}:{graph:Graph;active?:readonly number[];onSelect?:(v:number)=>void;weighted?:boolean;labels?:Record<number,string>;path?:readonly number[]}){
  const id=useId();
  const points: Point[]=graph.size===7?[[42,100],[135,35],[135,165],[225,100],[315,100],[70,240],[200,240]]:Array.from({length:graph.size},(_,i)=>[180+125*Math.cos(i*2*Math.PI/graph.size),135+100*Math.sin(i*2*Math.PI/graph.size)]);
  return <svg viewBox="0 0 360 280" role={onSelect?"group":"img"} aria-label="Graph vertices and edges" className="simulator-diagram">
    <DiagramArrow id={id}/>
    {graph.edges.map(([a,b,w],i)=>{
      const chosen=path.some((node,j)=>j>0&&((path[j-1]===a&&node===b)||(!graph.directed&&path[j-1]===b&&node===a)));
      return <DiagramEdge key={i} from={points[a]} to={points[b]} selfLoop={a===b} marker={graph.directed?id:undefined} offset={graph.directed&&graph.edges.some(([s,t])=>s===b&&t===a)?6:0} active={chosen} label={weighted?w??1:undefined}/>;
    })}
    {points.map(([x,y],i)=><DiagramNode key={i} x={x} y={y} label={vertexName(i)} active={active.includes(i)} selected={active.includes(i)} selectionLabel={"Vertex "+vertexName(i)} onSelect={onSelect?()=>onSelect(i):undefined}>{labels[i]!==undefined&&<text x={x} y={y+32} textAnchor="middle" fontSize={11} fill="currentColor">{labels[i]}</text>}</DiagramNode>)}
  </svg>;
}
