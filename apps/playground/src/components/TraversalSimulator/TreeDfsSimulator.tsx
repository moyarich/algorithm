import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { TreeFlowDiagram } from "./TreeFlowDiagram.js";

import { treeDfsFrames, type Mode } from "./TreeDfsFrames.js";

const examples=[
  {label:"Tree A",values:[1,2,3,4,5,null,6]},
  {label:"Skewed (four nodes)",values:[1,2,null,3,null,4]},
  {label:"Perfect (seven nodes)",values:[1,2,3,4,5,6,7]},
  {label:"Single node",values:[1]},
  {label:"Empty tree",values:[]},
  {label:"Unbalanced below root",values:[1,2,3,4,null,5,null,6]},
  {label:"Diameter below root",values:[1,2,null,3,4,5,null,null,6]},
];
export function TreeDfsSimulator({mode:initialMode="preorder",initialExample=0,compareOrders=false}:{mode?:Mode;initialExample?:number;compareOrders?:boolean}){
  const [mode,setMode]=useState<Mode>(initialMode);
  const [example,setExample]=useState(initialExample);
  return <section aria-label="Binary tree DFS trace">
    <label>Tree <select value={example} onChange={e=>setExample(Number(e.target.value))}>{examples.map((item,i)=><option key={item.label} value={i}>{item.label}</option>)}</select></label>
    {compareOrders&&<label> Order <select value={mode} onChange={e=>setMode(e.target.value as Mode)}>{["preorder","inorder","postorder"].map(order=><option key={order}>{order}</option>)}</select></label>}
    <TracePlayer key={mode+":"+example} frames={treeDfsFrames(mode,examples[example].values)} render={frame=><>
      <p role="status">{frame.note}</p>
      <TreeFlowDiagram nodes={frame.nodes} active={frame.active} returned={["depth","balance","diameter"].includes(mode)?frame.returned:{}}/>
      <p>Call stack (outermost → innermost): {frame.stack.join(" → ")||"Empty"}</p>
      <p>Current frames: {frame.stack.length} · Peak frames: {frame.peak}</p>
      {["preorder","inorder","postorder"].includes(mode)&&<p>Traversal: {frame.output.join(" → ")||"Empty"}</p>}
      {mode==="invert"&&<table><thead><tr><th>Node identity</th><th>Value</th><th>Left identity</th><th>Right identity</th></tr></thead><tbody>{frame.nodes.map(n=><tr key={n.id}><td>{n.id}</td><td>{n.value}</td><td>{n.left??"None"}</td><td>{n.right??"None"}</td></tr>)}</tbody></table>}
      {mode==="diameter"&&<p>Best diameter: {frame.best} edges</p>}
      {frame.result!==undefined&&<p>Result: {String(frame.result)}</p>}
    </>}/>
  </section>;
}
