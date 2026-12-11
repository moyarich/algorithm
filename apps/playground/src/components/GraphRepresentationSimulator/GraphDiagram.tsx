import { useId } from "react";
import { vertexName, type Graph } from "./GraphModel.js";
export function GraphDiagram({graph,active=[],onSelect,weighted=false,labels={},path=[]}:{graph:Graph;active?:readonly number[];onSelect?:(v:number)=>void;weighted?:boolean;labels?:Record<number,string>;path?:readonly number[]}){
  const id=useId();
  const points=graph.size===7?[[42,100],[135,35],[135,165],[225,100],[315,100],[70,240],[200,240]]:Array.from({length:graph.size},(_,i)=>[180+125*Math.cos(i*2*Math.PI/graph.size),135+100*Math.sin(i*2*Math.PI/graph.size)]);
  return <svg viewBox="0 0 360 280" role={onSelect?"group":"img"} aria-label="Graph vertices and edges" style={{width:"100%",maxWidth:560}}>
    <defs><marker id={id} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="currentColor"/></marker></defs>
    {graph.edges.map(([a,b,w],i)=>{
      const [x,y]=points[a],[u,v]=points[b],length=Math.hypot(u-x,v-y)||1,dx=(u-x)/length,dy=(v-y)/length;
      const chosen=path.some((node,j)=>j>0&&((path[j-1]===a&&node===b)||(!graph.directed&&path[j-1]===b&&node===a)));
      return <g key={i}><line x1={x+dx*18} y1={y+dy*18} x2={u-dx*21} y2={v-dy*21} stroke="currentColor" strokeWidth={chosen?4:1.5} markerEnd={graph.directed?"url(#"+id+")":undefined}/>{weighted&&<text x={(x+u)/2-dy*10} y={(y+v)/2+dx*10} fill="currentColor" fontSize={12}>{w??1}</text>}</g>;
    })}
    {points.map(([x,y],i)=><g key={i} role={onSelect?"button":undefined} tabIndex={onSelect?0:undefined} aria-label={onSelect?"Vertex "+vertexName(i):undefined} aria-pressed={onSelect?active.includes(i):undefined} onClick={onSelect?()=>onSelect(i):undefined} onKeyDown={onSelect?e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(i);}}:undefined}><circle cx={x} cy={y} r={18} fill={active.includes(i)?"var(--mf-accent,#667eea)":"var(--mf-bg,white)"} stroke="currentColor"/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor">{vertexName(i)}</text>{labels[i]!==undefined&&<text x={x} y={y+32} textAnchor="middle" fontSize={11} fill="currentColor">{labels[i]}</text>}</g>)}
  </svg>;
}
