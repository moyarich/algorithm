import { useState } from "react";
import { AnimatedSequence } from "../TracePlayer/AnimatedSequence.js";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { coinFrames,cookieFrames,jumpFrames,gasFrames } from "./GreedyDecisions.js";
type Mode="coins"|"cookies"|"jump"|"gas";
const jumpExamples=[[2,0,2,0,1],[2,3,1,1,4],[3,2,1,0,4],[0],[1,0,3]];
const gasExamples=[{gas:[1,2,3,4,5],cost:[3,4,5,1,2]},{gas:[5,1,2,3,4],cost:[4,4,1,5,1]},{gas:[2,3,4],cost:[3,4,3]},{gas:[1,4,2],cost:[3,2,2]}];
export function GreedyDecisionSimulator({mode,initialExample=0,initialStrategy,manual=false}:{mode:Mode;initialExample?:number;initialStrategy?:string;manual?:boolean}){
 const [example,setExample]=useState(initialExample),[strategy,setStrategy]=useState(initialStrategy??(mode==="coins"?"greedy":mode==="jump"?"forward":mode==="gas"?"greedy":"sorted")),[picked,setPicked]=useState<number[]>([]),[start,setStart]=useState(0);
 const amount=example===0?63:6,coins=example===0?[25,10,5,1]:[4,3,1],remaining=amount-picked.reduce((a,b)=>a+b,0);
 const gas=gasExamples[example]??gasExamples[0];
 const options=mode==="coins"?["greedy","dp"]:mode==="jump"?["dp","backward","forward"]:mode==="gas"?["brute","greedy","prefix","trip"]:[];
 const labels=mode==="coins"?["63 cents: standard coins","6 cents: counterexample"]:mode==="jump"?["Backward goal example","Reachable","Blocked","Single index","Unreachable high jump"]:mode==="gas"?["Standard circuit","Later reset","Total deficit","Three-stop lesson circuit"]:["Lesson example","Exchange example","Smallest sufficient cookie"];
 const frames=mode==="coins"?coinFrames(amount,coins,strategy==="dp"?"dp":"greedy"):mode==="cookies"?cookieFrames(example===0?[3,1,2,2]:example===1?[1,2]:[1,3,4],example===0?[1,3,2,1]:example===1?[2,3]:[1,2,4]):mode==="jump"?jumpFrames(jumpExamples[example],strategy as "dp"|"backward"|"forward"):gasFrames(gas.gas,gas.cost,strategy as "brute"|"greedy"|"prefix"|"trip",Math.min(start,gas.gas.length-1));
 return <section aria-label="Greedy decision trace">
 <label>Example <select value={example} onChange={e=>{setExample(Number(e.target.value));setPicked([]);}}>{labels.map((label,i)=><option key={i} value={i}>{label}</option>)}</select></label>{" "}
 {options.length>0&&<label>Strategy <select value={strategy} onChange={e=>setStrategy(e.target.value)}>{options.map(v=><option key={v}>{v}</option>)}</select></label>}
 {mode==="coins"&&manual&&<div><p>Remaining: {remaining} · Coins selected: {picked.length}</p>{coins.map(c=><button key={c} type="button" disabled={c>remaining} onClick={()=>setPicked([...picked,c])}>{c}¢</button>)} <button type="button" onClick={()=>setPicked([])}>Reset</button><p>{picked.join(" + ")||"Choose coins"}{remaining===0?" = "+amount+"¢":""}</p></div>}
 {mode==="gas"&&<><p>Gas: {gas.gas.join(", ")} · Cost: {gas.cost.join(", ")}</p>{strategy==="trip"&&<label>Start <select value={Math.min(start,gas.gas.length-1)} onChange={e=>setStart(Number(e.target.value))}>{gas.gas.map((_,i)=><option key={i}>{i}</option>)}</select></label>}</>}
 {mode==="jump"&&<p>Input: {jumpExamples[example].join(", ")}</p>}
 <TracePlayer key={[mode,example,strategy,start].join(":")} frames={frames} render={frame=><><p role="status">{frame.note}</p><AnimatedSequence values={frame.values} active={frame.active}/><p>{frame.state}</p><p>{mode==="gas"?"Rejected starts":mode==="jump"?"Selected indices":"Selected items"}: {frame.chosen.join(", ")||"None"}</p>{frame.result!==undefined&&<p>Result: {frame.result}</p>}</>}/>
 </section>;
}
