import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { fromLevelOrder, treeRows, type TreeNode, type TreeRow } from "./TreeModel.js";
import { TreeDiagram } from "./TreeDiagram.js";

type Mode="preorder"|"inorder"|"postorder"|"depth"|"invert"|"balance"|"diameter";

type Frame={note:string;nodes:TreeRow[];stack:string[];active:number|null;output:number[];returned:Record<number,number>;peak:number;best:number;result?:number|boolean};
const examples=[
  {label:"Tree A",values:[1,2,3,4,5,null,6]},
  {label:"Skewed (four nodes)",values:[1,2,null,3,null,4]},
  {label:"Perfect (seven nodes)",values:[1,2,3,4,5,6,7]},
  {label:"Single node",values:[1]},
  {label:"Empty tree",values:[]},
  {label:"Unbalanced below root",values:[1,2,3,4,null,5,null,6]},
  {label:"Diameter below root",values:[1,2,null,3,4,5,null,null,6]},
];
export function treeDfsFrames(mode:Mode,values:readonly (number|null)[]):Frame[]{
  const root=fromLevelOrder(values),frames:Frame[]=[],stack:string[]=[],output:number[]=[],returned:Record<number,number>={};
  let peak=0,best=0,result:number|boolean|undefined;
  const record=(note:string,active:number|null=null)=>frames.push({note,nodes:treeRows(root),stack:[...stack],active,output:[...output],returned:{...returned},peak,best,result});
  function walk(node:TreeNode|null):number{
    stack.push(node?String(node.value):"None");peak=Math.max(peak,stack.length);record("Enter "+(node?.value??"None"),node?.id??null);
    if(!node){record("Empty subtree returns 0");stack.pop();return 0;}
    const visit=()=>{output.push(node.value);record("Visit "+node.value,node.id);};
    if(mode==="preorder")visit();
    if(mode==="invert"){[node.left,node.right]=[node.right,node.left];record("Exchange left and right references",node.id);}
    const left=walk(node.left);
    if(mode==="balance"&&left===-1){returned[node.id]=-1;record("Propagate left sentinel; skip right subtree",node.id);stack.pop();return -1;}
    if(mode==="inorder")visit();
    const right=walk(node.right);
    if(mode==="postorder")visit();
    let height=1+Math.max(left,right);
    if(mode==="balance"&&(right===-1||Math.abs(left-right)>1))height=-1;
    if(mode==="diameter"){best=Math.max(best,left+right);record("Candidate diameter: "+left+" + "+right+" edges; best = "+best,node.id);}
    returned[node.id]=height;record("Return "+height+" from "+node.value,node.id);stack.pop();return height;
  }
  record("Ready");
  const height=walk(root);
  if(mode==="depth")result=height;
  if(mode==="balance")result=height!==-1;
  if(mode==="diameter")result=best;
  record("Finished");return frames;
}

export function TreeDfsSimulator({mode:initialMode="preorder",initialExample=0,compareOrders=false}:{mode?:Mode;initialExample?:number;compareOrders?:boolean}){
  const [mode,setMode]=useState<Mode>(initialMode);
  const [example,setExample]=useState(initialExample);
  return <section aria-label="Binary tree DFS trace">
    <label>Tree <select value={example} onChange={e=>setExample(Number(e.target.value))}>{examples.map((item,i)=><option key={item.label} value={i}>{item.label}</option>)}</select></label>
    {compareOrders&&<label> Order <select value={mode} onChange={e=>setMode(e.target.value as Mode)}>{["preorder","inorder","postorder"].map(order=><option key={order}>{order}</option>)}</select></label>}
    <TracePlayer key={mode+":"+example} frames={treeDfsFrames(mode,examples[example].values)} render={frame=><>
      <p role="status">{frame.note}</p>
      <TreeDiagram nodes={frame.nodes} active={frame.active} returned={["depth","balance","diameter"].includes(mode)?frame.returned:{}}/>
      <p>Call stack (outermost → innermost): {frame.stack.join(" → ")||"Empty"}</p>
      <p>Current frames: {frame.stack.length} · Peak frames: {frame.peak}</p>
      {["preorder","inorder","postorder"].includes(mode)&&<p>Traversal: {frame.output.join(" → ")||"Empty"}</p>}
      {mode==="invert"&&<table><thead><tr><th>Node identity</th><th>Value</th><th>Left identity</th><th>Right identity</th></tr></thead><tbody>{frame.nodes.map(n=><tr key={n.id}><td>{n.id}</td><td>{n.value}</td><td>{n.left??"None"}</td><td>{n.right??"None"}</td></tr>)}</tbody></table>}
      {mode==="diameter"&&<p>Best diameter: {frame.best} edges</p>}
      {frame.result!==undefined&&<p>Result: {String(frame.result)}</p>}
    </>}/>
  </section>;
}
