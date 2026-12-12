import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { fromLevelOrder, treeRows } from "./TreeModel.js";
import { TreeDiagram } from "./TreeDiagram.js";

import { pairFrames, pathFrames } from "./TreePathFrames.js";

const sameExamples=[
  {label:"Identical trees",a:[1,2,3,4],b:[1,2,3,4]},
  {label:"Same values, different shape",a:[1,2,3,4],b:[1,2,3,null,4]},
  {label:"Different values",a:[1,2,3],b:[1,2,4]},
  {label:"Both empty",a:[],b:[]},
];
const mirrorExamples=[
  {label:"Symmetric",values:[1,2,2,3,4,4,3]},
  {label:"Not symmetric",values:[1,2,2,null,3,null,3]},
  {label:"Single node",values:[1]},
  {label:"Empty tree",values:[]},
];
export function TreePathSimulator({mode}:{mode:"same"|"symmetric"|"path"|"paths"}){
  const [index,setIndex]=useState(0);
  const [target,setTarget]=useState(mode==="paths"?22:20);
  const [broken,setBroken]=useState<"none"|"no-pop"|"no-copy">("none");
  if(mode==="same"||mode==="symmetric"){
    const mirror=mode==="symmetric",examples=mirror?mirrorExamples:sameExamples;
    const root=mirror?fromLevelOrder(mirrorExamples[index].values):null;
    const a=mirror?root?.left??null:fromLevelOrder(sameExamples[index].a);
    const b=mirror?root?.right??null:fromLevelOrder(sameExamples[index].b);
    return <section aria-label="Parallel tree comparison">
      <label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{examples.map((example,i)=><option key={i} value={i}>{example.label}</option>)}</select></label>
      <TracePlayer key={mode+index} frames={pairFrames(a,b,mirror)} render={frame=><>
        <p role="status">{frame.note}</p>
        {mirror?<TreeDiagram nodes={treeRows(root)} active={frame.left} highlighted={frame.right===null?[]:[frame.right]}/>:<div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:12}}><div><h4>Tree A</h4><TreeDiagram nodes={treeRows(a)} active={frame.left}/></div><div><h4>Tree B</h4><TreeDiagram nodes={treeRows(b)} active={frame.right}/></div></div>}
        <p>Pair stack: {frame.stack.join(" → ")||"Empty"}</p>
        {frame.result!==undefined&&<p>Return: {String(frame.result)}</p>}
      </>}/>
    </section>;
  }
  const all=mode==="paths",root=fromLevelOrder(index===1?[]:all?[5,4,8,11,null,13,4,7,2,null,null,5,1]:[5,4,8,10,null,null,7]);
  return <section aria-label="Root-to-leaf path sum">
    <label>Tree <select value={index} onChange={e=>setIndex(Number(e.target.value))}><option value={0}>Lesson tree</option><option value={1}>Empty tree</option></select></label>{" "}
    <label>Target <input type="number" min={-100} max={100} value={target} onChange={e=>setTarget(Math.max(-100,Math.min(100,Math.trunc(Number(e.target.value)||0))))}/></label>
    {all&&<label>Implementation <select value={broken} onChange={e=>setBroken(e.target.value as typeof broken)}><option value="none">Correct</option><option value="no-pop">Omit pop</option><option value="no-copy">Store shared path</option></select></label>}
    <TracePlayer key={mode+index+":"+target+broken} frames={pathFrames(root,target,all,broken)} render={frame=><>
      <p role="status">{frame.note}</p><TreeDiagram nodes={treeRows(root)} active={frame.active} highlighted={frame.ids}/>
      <table><thead><tr><th>Frame value</th><th>Remaining target</th></tr></thead><tbody>{frame.stack.map((f,i)=><tr key={i}><td>{f.value??"None"}</td><td>{f.remaining}</td></tr>)}</tbody></table>
      <p>Current path: {frame.path.join(" → ")||"Empty"}</p>
      {all&&<p>Appends: {frame.appends} · Pops: {frame.pops}</p>}
      <p>Matching paths: {JSON.stringify(frame.matches)}</p>
      {frame.result!==undefined&&<p>{all?"Result paths: "+JSON.stringify(frame.matches):"Result: "+String(frame.result)}</p>}
    </>}/>
  </section>;
}
