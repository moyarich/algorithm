import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { searchFrames,type SearchMode,type SearchNode } from "./SearchDecisions.js";

const labels:Record<SearchMode,string>={"subsets-binary":"Include / exclude","subsets-loop":"Choose next element",permutations:"Permutations",combinations:"Combinations","combination-sum":"Combination Sum",swap:"Swap positions",bundle:"Select each item at most once"};
function DecisionTree({nodes,active}:{nodes:SearchNode[];active:number|null}){
 const visible=nodes.slice(-30),ids=new Set(visible.map(n=>n.id));
 return <div aria-label="Generated decision tree (latest 30 calls)" style={{maxHeight:300,overflow:"auto",border:"1px solid #888",padding:6}}>{visible.map(n=><div key={n.id} style={{marginLeft:Math.min(12,n.depth)*14,padding:"2px 4px",fontWeight:n.id===active?700:400,borderLeft:n.id===active?"3px solid #d18b21":"1px solid #888"}}>{n.parent===null?"Root":ids.has(n.parent)?"↳":"… ↳"} #{n.id}: {n.label}</div>)}</div>;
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
