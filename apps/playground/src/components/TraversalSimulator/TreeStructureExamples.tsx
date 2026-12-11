import { useId, useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { fromLevelOrder, treeRows, type TreeNode } from "./TreeModel.js";
import { TreeDiagram } from "./TreeDiagram.js";

const shapes=[
  {label:"Cycle",points:[[80,30],[35,110],[125,110]],edges:[[0,1],[1,2],[2,0]],note:"Following child references can revisit a node already on the current path."},
  {label:"Disconnected forest",points:[[35,30],[125,30],[35,110],[125,110]],edges:[[0,2],[1,3]],note:"A single root cannot reach every node."},
  {label:"Shared child",points:[[80,20],[35,65],[125,65],[80,125]],edges:[[0,1],[0,2],[1,3],[2,3]],note:"Two paths reach the same child; naive counting counts it twice."},
];
function InvalidTrees(){
  const id=useId();
  return <section aria-label="Non-tree structures">{shapes.map((shape,i)=><div key={shape.label}><h4>{shape.label}</h4><svg viewBox="0 0 160 150" role="img" aria-label={shape.label} style={{width:"100%",maxWidth:250}}>
    <defs><marker id={id+i} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="currentColor"/></marker></defs>
    {shape.edges.map(([a,b],j)=>{const [x,y]=shape.points[a],[u,v]=shape.points[b],length=Math.hypot(u-x,v-y);return <line key={j} x1={x} y1={y} x2={u-(u-x)*14/length} y2={v-(v-y)*14/length} stroke="currentColor" markerEnd={"url(#"+id+i+")"}/>;})}
    {shape.points.map(([x,y],j)=><g key={j}><circle cx={x} cy={y} r={13} fill="var(--mf-bg,white)" stroke="currentColor"/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor">{j+1}</text></g>)}
  </svg><p>{shape.note}</p></div>)}</section>;
}
type WalkFrame={note:string;pending:number[];visited:number[];active:number|null};
export function frontierFrames(root:TreeNode|null,breadth:boolean):WalkFrame[]{
  const pending:TreeNode[]=root?[root]:[],visited:number[]=[],frames:WalkFrame[]=[];
  const record=(note:string,active:number|null=null)=>frames.push({note,pending:pending.map(n=>n.id),visited:[...visited],active});
  record("Seed frontier");
  while(pending.length){
    const node=breadth?pending.shift()!:pending.pop()!;
    visited.push(node.id);record("Visit "+node.value,node.id);
    const children=breadth?[node.left,node.right]:[node.right,node.left];
    for(const child of children)if(child)pending.push(child);
    record("Add existing children",node.id);
  }
  record("Finished");return frames;
}
type DepthFrame={note:string;active:number|null;stack:string[];returned:Record<number,number>;result?:number};
export function minimumDepthFrames(root:TreeNode|null,broken=false):DepthFrame[]{
  const frames:DepthFrame[]=[],stack:string[]=[],returned:Record<number,number>={};
  const record=(note:string,active:number|null=null,result?:number)=>frames.push({note,active,stack:[...stack],returned:{...returned},result});
  function visit(node:TreeNode|null):number{
    stack.push(String(node?.value??"None"));record("Enter",node?.id??null);
    if(!node){record("Empty tree returns 0");stack.pop();return 0;}
    const l=visit(node.left),r=visit(node.right);
    const depth=1+(broken?Math.min(l,r):!node.left?r:!node.right?l:Math.min(l,r));
    returned[node.id]=depth;record("Return "+depth+" from "+node.value,node.id);stack.pop();return depth;
  }
  const depth=visit(root);record("Finished",null,depth);return frames;
}
export function TreeStructureExamples({mode}:{mode:"invalid"|"frontier"|"minimum-depth"}){
  const [breadth,setBreadth]=useState(false),[broken,setBroken]=useState(false);
  if(mode==="invalid")return <InvalidTrees/>;
  const root=fromLevelOrder(mode==="frontier"?[1,2,3,4,5,null,6]:[1,null,2,null,3]),nodes=treeRows(root);
  const value=(id:number)=>nodes.find(n=>n.id===id)?.value;
  if(mode==="frontier")return <section><label>Container <select value={breadth?"queue":"stack"} onChange={e=>setBreadth(e.target.value==="queue")}><option value="stack">Stack (DFS)</option><option value="queue">Queue (BFS)</option></select></label><TracePlayer key={String(breadth)} frames={frontierFrames(root,breadth)} render={frame=><><p role="status">{frame.note}</p><TreeDiagram nodes={nodes} active={frame.active} highlighted={frame.visited}/><p>Pending ({breadth?"front first":"top last"}): {frame.pending.map(value).join(" → ")||"Empty"}</p><p>Visited: {frame.visited.map(value).join(" → ")||"Empty"}</p></>}/></section>;
  return <section><label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/> Broken: count absent child as a path</label><TracePlayer key={String(broken)} frames={minimumDepthFrames(root,broken)} render={frame=><><p role="status">{frame.note}</p><TreeDiagram nodes={nodes} active={frame.active} returned={frame.returned}/><p>Stack: {frame.stack.join(" → ")||"Empty"}</p>{frame.result!==undefined&&<p>Minimum depth in nodes: {frame.result}</p>}</>}/></section>;
}
