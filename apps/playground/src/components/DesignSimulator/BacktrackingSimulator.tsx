import { useState } from "react";
import { TraceFlowDiagram, traceEdge, type TraceFlowNode } from "../TracePlayer/TraceFlowDiagram.js";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { searchFrames,type SearchMode,type SearchNode } from "./SearchDecisions.js";

const labels:Record<SearchMode,string>={"subsets-binary":"Include / exclude","subsets-loop":"Choose next element",permutations:"Permutations",combinations:"Combinations","combination-sum":"Combination Sum",swap:"Swap positions",bundle:"Select each item at most once"};
function DecisionTree({nodes,active}:{nodes:SearchNode[];active:number|null}){
 const visible=nodes.slice(-30),ids=new Set(visible.map(n=>n.id));
 const levels=new Map<number,number>();
 const flowNodes:TraceFlowNode[]=visible.map(n=>{
   const column=levels.get(n.depth)??0;levels.set(n.depth,column+1);
   return {id:String(n.id),type:"trace",position:{x:column*240,y:n.depth*80},
     data:{label:n.label,annotation:"#"+n.id+(n.parent!==null&&!ids.has(n.parent)?" · earlier parent":""),active:n.id===active}};
 });
 const edges=visible.flatMap(n=>n.parent!==null&&ids.has(n.parent)?[traceEdge(String(n.parent),String(n.id),true)]:[]);
 return <><TraceFlowDiagram nodes={flowNodes} edges={edges} label="Generated decision tree" height={360}/><p>Showing {visible.length} of {nodes.length} generated calls.</p></>;
}
export function BacktrackingSimulator({mode:initialMode="subsets-binary",initialBroken=false,compare=false}:{mode?:SearchMode;initialBroken?:boolean;compare?:boolean}){
 const [mode,setMode]=useState(initialMode),[size,setSize]=useState(3),[k,setK]=useState(2),[target,setTarget]=useState(7),[broken,setBroken]=useState(initialBroken),[example,setExample]=useState(0);
 const sum=mode==="combination-sum"||mode==="bundle";
 const input=mode==="bundle"?[5,10,15,20,25,30]:sum?example===0?[2,3,6,7]:[2,3,5]:Array.from({length:size},(_,i)=>i+1);
 const actualTarget=mode==="bundle"?50:target;
 return <section aria-label="Recursive search simulator">
 {compare&&<label>Strategy <select value={mode} onChange={e=>{setMode(e.target.value as SearchMode);setBroken(false);}}>{Object.entries(labels).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>}
 {!sum&&<label>Input size <select value={size} onChange={e=>setSize(Number(e.target.value))}>{[1,2,3,4].map(v=><option key={v}>{v}</option>)}</select></label>}
 {mode==="combinations"&&<label> k <select value={Math.min(k,size)} onChange={e=>setK(Number(e.target.value))}>{Array.from({length:size+1},(_,i)=><option key={i}>{i}</option>)}</select></label>}
 {mode==="combination-sum"&&<><label> Candidates <select value={example} onChange={e=>setExample(Number(e.target.value))}><option value={0}>2, 3, 6, 7</option><option value={1}>2, 3, 5</option></select></label><label> Target <input type="number" min={0} max={10} value={target} onChange={e=>setTarget(Math.max(0,Math.min(10,Math.trunc(Number(e.target.value)||0))))}/></label></>}
 {mode==="permutations"&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/> Omit undo of used index</label>}
 <p>Input: [{input.join(", ")}]{sum?" · Target: "+actualTarget:""}</p>
 <TracePlayer key={[mode,size,k,target,broken,example].join(":")} frames={searchFrames(input,mode,Math.min(k,size),actualTarget,broken)} render={frame=><>
 <p role="status">{frame.note}</p><p>Path: [{frame.path.join(", ")}] · Calls: {frame.calls} · Prunes: {frame.pruned}</p>
 <p>Stack: {frame.stack.join(" → ")||"Empty"}</p>{mode==="permutations"&&<p>Used indices: {frame.used.join(", ")||"None"}</p>}
 <DecisionTree nodes={frame.nodes} active={frame.active}/><p>Saved results ({frame.answers.length}): {JSON.stringify(frame.answers)}</p>{frame.result!==undefined&&<p>Final count: {frame.result}</p>}
 </>}/>
 </section>;
}
