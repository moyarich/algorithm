import type { TreeRow } from "./TreeModel.js";

export function TreeDiagram({nodes,active,returned={},highlighted=[],onSelect,rejected,numbered=[]}:{nodes:TreeRow[];active:number|null;returned?:Record<number,number>;highlighted?:readonly number[];onSelect?:(id:number)=>void;rejected?:number;numbered?:readonly number[]}){
  if(!nodes.length)return <p>Empty tree</p>;
  const byId=new Map(nodes.map(n=>[n.id,n])),positions=new Map<number,[number,number]>();
  let column=0,maxDepth=0;
  function place(id:number|null,depth:number){if(id===null)return;const n=byId.get(id)!;place(n.left,depth+1);positions.set(id,[40+column++*65,35+depth*65]);maxDepth=Math.max(maxDepth,depth);place(n.right,depth+1);}
  place(nodes[0].id,0);
  return <svg viewBox={"0 0 "+Math.max(100,column*65+15)+" "+(maxDepth*65+75)} role={onSelect?"group":"img"} aria-label="Binary tree reference structure" style={{width:"100%",maxWidth:580}}>
    {nodes.flatMap(node=>(["left","right"] as const).map(side=>{const child=node[side];if(child===null)return null;const [x,y]=positions.get(node.id)!,[u,v]=positions.get(child)!;return <g key={node.id+side}><line x1={x} y1={y} x2={u} y2={v} stroke="currentColor"/><text x={(x+u)/2} y={(y+v)/2-4} fill="currentColor" fontSize={10}>{side==="left"?"L":"R"}</text></g>;}))}
    {nodes.map(node=>{const [x,y]=positions.get(node.id)!;return <g key={node.id} role={onSelect?"button":undefined} tabIndex={onSelect?0:undefined} aria-label={onSelect?"Select node "+node.value:undefined} aria-pressed={onSelect?highlighted.includes(node.id):undefined} onClick={onSelect?()=>onSelect(node.id):undefined} onKeyDown={onSelect?e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(node.id);}}:undefined} style={{cursor:onSelect?"pointer":undefined}}><circle cx={x} cy={y} r={18} fill={active===node.id||highlighted.includes(node.id)?"var(--mf-accent,#667eea)":"var(--mf-bg,white)"} stroke={rejected===node.id?"#dc2626":"currentColor"} strokeWidth={rejected===node.id?3:1}/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor">{node.value}</text>{numbered.includes(node.id)&&<text x={x+20} y={y-18} fontSize={11} fill="currentColor">{numbered.indexOf(node.id)+1}</text>}{returned[node.id]!==undefined&&<text x={x} y={y+30} textAnchor="middle" fill="currentColor" fontSize={10}>ret {returned[node.id]}</text>}</g>;})}
  </svg>;
}
