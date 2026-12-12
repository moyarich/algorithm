import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { TreeFlowDiagram } from "./TreeFlowDiagram.js";

import { bstFrames, type Mode } from "./BstFrames.js";

export function BstSimulator({mode,initialExample=0}:{mode:Mode;initialExample?:number}){
  const [example,setExample]=useState(initialExample),[target,setTarget]=useState(mode==="insert"?5:mode==="delete"?3:7),[k,setK]=useState(3),[pair,setPair]=useState(0);
  const pairs=[[4,7],[1,14],[13,14],[3,7],[6,6]];
  const validation=["local","bounds","validate-inorder"].includes(mode);
  return <section aria-label="Binary search tree simulation">
    {(validation||mode==="insert")&&<label>Example <select value={example} onChange={e=>setExample(Number(e.target.value))}>{(validation?["Reference BST","Ancestor-bound violation","Duplicate value"]:["Insert one value","Build reference order","Build sorted order"]).map((label,i)=><option key={i} value={i}>{label}</option>)}</select></label>}
    {(mode==="search"||mode==="delete"||mode==="insert"&&example===0)&&<label> Target <input type="number" min={-99} max={99} value={target} onChange={e=>setTarget(Math.max(-99,Math.min(99,Math.trunc(Number(e.target.value)||0))))}/></label>}
    {(mode==="kth"||mode==="rank")&&<label> k <input type="number" min={1} max={9} value={k} onChange={e=>setK(Math.max(1,Math.min(9,Math.trunc(Number(e.target.value)||1))))}/></label>}
    {mode==="lca"&&<label>Targets <select value={pair} onChange={e=>setPair(Number(e.target.value))}>{pairs.map(([a,b],i)=><option key={i} value={i}>{a} and {b}</option>)}</select></label>}
    <TracePlayer key={mode+":"+example+":"+target+":"+k+":"+pair} frames={bstFrames(mode,example,target,k,...pairs[pair] as [number,number])} render={frame=><>
      <p role="status">{frame.note}</p><TreeFlowDiagram nodes={frame.nodes} active={frame.active} highlighted={frame.seen} rejected={frame.rejected} returned={frame.counts}/>
      <p>Nodes: {frame.nodes.length} · Height in nodes: {frame.height} · Touched: {frame.seen.length}</p>
      {frame.stack.length>0&&<p>Stack (top last): {frame.stack.join(" → ")}</p>}
      {Object.keys(frame.ranges).length>0&&<table><thead><tr><th>Node</th><th>Permitted range</th></tr></thead><tbody>{frame.nodes.filter(n=>frame.ranges[n.id]).map(n=><tr key={n.id}><td>{n.value}</td><td>{frame.ranges[n.id]}</td></tr>)}</tbody></table>}
      {["inorder","validate-inorder","kth"].includes(mode)&&<p>Popped: {frame.output.join(" → ")||"Empty"}{mode==="kth"?" · "+frame.output.length+"/"+k:""}</p>}
      {mode==="rank"&&<p>Remaining rank: {frame.rank}</p>}
      {mode==="kth"&&<p>Never pushed: {frame.nodes.length-frame.seen.length} · Pushed but not popped: {frame.seen.length-frame.output.length}</p>}
      {frame.result!==undefined&&<p>Result: {frame.result}</p>}
    </>}/>
  </section>;
}
