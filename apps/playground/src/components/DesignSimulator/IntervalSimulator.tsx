import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { intervalFrames,type Interval,type IntervalMode,type IntervalFrame } from "./IntervalDecisions.js";
const examples:{label:string;values:Interval[]}[]=[
 {label:"Scheduling",values:[[1,3],[2,5],[4,7],[8,10]]},
 {label:"Touching endpoints",values:[[1,2],[2,3],[3,4],[4,5]]},
 {label:"Earliest-start counterexample",values:[[1,10],[2,3],[4,5]]},
 {label:"Shortest-duration counterexample",values:[[1,5],[4,7],[6,10]]},
 {label:"Merge ranges",values:[[1,3],[2,6],[8,10],[15,18]]},
 {label:"Meeting rooms",values:[[1,5],[8,10],[2,6],[5,9],[3,4],[9,12]]},
 {label:"Balloons",values:[[1,6],[2,8],[7,12],[10,16]]},
 {label:"Equal starts",values:[[1,4],[1,2],[2,3],[3,4]]},
 {label:"Empty",values:[]},
 {label:"Touch at 3",values:[[1,3],[3,5]]},
 {label:"Fewest-conflicts counterexample",values:[[0,2],[0,2],[0,2],[1,3],[3,5],[4,7],[6,8],[8,10],[9,11],[9,11],[9,11]]},
];
const modes:IntervalMode[]=["finish","start","duration","conflicts","replace","dp","exhaustive","merge","heap","sweep","count","arrows","overlap"];
function Timeline({values,frame,mode}:{values:Interval[];frame:IntervalFrame;mode:IntervalMode}){
 const reduced = useReducedMotion();
 const low=Math.min(0,...values.map(v=>v[0])),high=Math.max(1,...values.map(v=>v[1])),x=(v:number)=>54+vToFraction(v)*350;
 function vToFraction(v:number){return (v-low)/(high-low);}
 const height=values.length*31+50;
 return <svg viewBox={"0 0 430 "+height} role="img" aria-label="Interval timeline" style={{width:"100%",maxWidth:650}}>
 <line x1={54} x2={404} y1={height-25} y2={height-25} stroke="currentColor"/>
 {Array.from({length:high-low+1},(_,i)=>low+i).map(v=><g key={v}><line x1={x(v)} x2={x(v)} y1={height-29} y2={height-21} stroke="currentColor"/><text x={x(v)} y={height-7} fontSize={10} textAnchor="middle" fill="currentColor">{v}</text></g>)}
 {values.map(([s,e],i)=>{const y=20+i*31,hit=frame.points.some(p=>s<=p&&p<=e),fill=frame.rejected.includes(i)?"#b86b64":frame.kept.includes(i)||hit?"#6dbe8d":"#91a9d0";return <g key={i}><text x={4} y={y+5} fontSize={11} fill="currentColor">{i}: {frame.rooms[i]?"R"+frame.rooms[i]:""}</text><motion.rect x={x(s)} y={y-9} width={Math.max(2,x(e)-x(s))} height={18} rx={3} initial={false} animate={{fill, strokeWidth:frame.active===i?3:1}} transition={{duration:reduced?0:0.18}} stroke={frame.active===i?"#e0a12a":"currentColor"}/><text x={(x(s)+x(e))/2} y={y+4} textAnchor="middle" fontSize={10} fill="#17212b">{s}–{e}</text></g>;})}
 {frame.points.map(p=><line key={p} x1={x(p)} x2={x(p)} y1={3} y2={height-28} stroke="#16844a" strokeWidth={2}/>)}
 {(frame.time??(mode==="arrows"?null:frame.boundary))!==null&&<line x1={x((frame.time??frame.boundary)!)} x2={x((frame.time??frame.boundary)!)} y1={3} y2={height-28} stroke="#d18b21" strokeDasharray="4 3" strokeWidth={2}/>}
 </svg>;
}
export function IntervalSimulator({mode:initialMode="finish",initialExample=0,compare=false,initialWrong=false}:{mode?:IntervalMode;initialExample?:number;compare?:boolean;initialWrong?:boolean}){
 const [mode,setMode]=useState(initialMode),[example,setExample]=useState(initialExample),[wrong,setWrong]=useState(initialWrong);
 const values=examples[example].values;
 return <section aria-label="Interval algorithm simulator">
 <label>Example <select value={example} onChange={e=>setExample(Number(e.target.value))}>{examples.map((v,i)=><option key={i} value={i}>{v.label}</option>)}</select></label>{" "}
 {compare&&<label>Strategy <select value={mode} onChange={e=>{setMode(e.target.value as IntervalMode);setWrong(false);}}>{modes.map(v=><option key={v}>{v}</option>)}</select></label>}
 {["overlap","finish","start","sweep","arrows"].includes(mode)&&<label><input type="checkbox" checked={wrong} onChange={e=>setWrong(e.target.checked)}/> {mode==="overlap"?"Closed endpoints":"Incorrect equality comparison"}</label>}
 <TracePlayer key={[mode,example,wrong].join(":")} frames={intervalFrames(values,mode,wrong)} render={frame=><><p role="status">{frame.note}</p><Timeline values={values} frame={frame} mode={mode}/>
 <p>Kept: {frame.kept.map(i=>i+":"+values[i].join("–")).join(", ")||"None"} · Rejected: {frame.rejected.join(", ")||"None"}</p>
 {mode==="heap"&&<p>Heap availability array: {frame.heap.join(", ")||"Empty"}</p>}
 {(mode==="sweep"||mode==="count")&&<p>Time: {frame.time??"—"} · Active: {frame.running} · Peak: {frame.peak}</p>}
 {mode==="arrows"&&<p>Arrow positions: {frame.points.join(", ")||"None"}</p>}
 {mode==="merge"&&<p>Combined groups: {JSON.stringify(frame.groups)}</p>}
 {mode==="dp"&&<p>DP by original index: {values.map((_,i)=>frame.table[i]??"—").join(", ")}</p>}
 {frame.result!==undefined&&<p>Result: {frame.result}</p>}</>}/>
 </section>;
}
