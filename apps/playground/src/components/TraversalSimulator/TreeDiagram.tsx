import { DiagramNode } from "../TracePlayer/DiagramNode.js";
import type { TreeRow } from "./TreeModel.js";

export function TreeDiagram({nodes,active,returned={},highlighted=[],onSelect,rejected,numbered=[]}:{nodes:TreeRow[];active:number|null;returned?:Record<number,number>;highlighted?:readonly number[];onSelect?:(id:number)=>void;rejected?:number;numbered?:readonly number[]}){
  if(!nodes.length)return <p>Empty tree</p>;
  const byId=new Map(nodes.map(n=>[n.id,n])),positions=new Map<number,[number,number]>();
  let column=0,maxDepth=0;
  function place(id:number|null,depth:number){if(id===null)return;const n=byId.get(id)!;place(n.left,depth+1);positions.set(id,[40+column++*65,35+depth*65]);maxDepth=Math.max(maxDepth,depth);place(n.right,depth+1);}
  place(nodes[0].id,0);
  return <svg viewBox={"0 0 "+Math.max(100,column*65+15)+" "+(maxDepth*65+75)} role={onSelect?"group":"img"} aria-label="Binary tree reference structure" className="simulator-diagram">
    {nodes.flatMap(node=>(["left","right"] as const).map(side=>{const child=node[side];if(child===null)return null;const [x,y]=positions.get(node.id)!,[u,v]=positions.get(child)!;return <g key={node.id+side}><line x1={x} y1={y} x2={u} y2={v} stroke="currentColor"/><text x={(x+u)/2} y={(y+v)/2-4} fill="currentColor" fontSize={10}>{side==="left"?"L":"R"}</text></g>;}))}
    {nodes.map(node=>{const [x,y]=positions.get(node.id)!;return <DiagramNode key={node.id} x={x} y={y} label={node.value} active={active===node.id||highlighted.includes(node.id)} rejected={rejected===node.id} selected={highlighted.includes(node.id)} selectionLabel={"Select node "+node.value} onSelect={onSelect?()=>onSelect(node.id):undefined}>{numbered.includes(node.id)&&<text x={x+20} y={y-18} fontSize={11} fill="currentColor">{numbered.indexOf(node.id)+1}</text>}{returned[node.id]!==undefined&&<text x={x} y={y+30} textAnchor="middle" fill="currentColor" fontSize={10}>ret {returned[node.id]}</text>}</DiagramNode>;})}
  </svg>;
}
