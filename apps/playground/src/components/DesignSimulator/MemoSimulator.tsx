import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { memoFrames,type MemoMode } from "./MemoDecisions.js";
const modes:MemoMode[]=["fibonacci","stairs","robber","cache-key","coins"];
const fmt=(v:number)=>Number.isFinite(v)?String(v):"∞";
export function MemoSimulator({mode:initialMode="fibonacci",initialMemo=true,compare=false}:{mode?:MemoMode;initialMemo?:boolean;compare?:boolean}){
 const reduced=useReducedMotion();
 const [mode,setMode]=useState(initialMode),[memo,setMemo]=useState(initialMemo),[n,setN]=useState(initialMode==="stairs"?4:6),[example,setExample]=useState(0),[broken,setBroken]=useState(false);
 const examples=mode==="coins"?[{label:"1, 3, 4 → 6",values:[1,3,4],n:6},{label:"2 → 3",values:[2],n:3},{label:"2, 4 → 7",values:[2,4],n:7},{label:"Zero amount",values:[1,3,4],n:0}]:[{label:"2, 7, 9, 3, 1",values:[2,7,9,3,1],n:0},{label:"2, 1, 1, 2",values:[2,1,1,2],n:0},{label:"Empty",values:[],n:0}];
 const selected=examples[example]??examples[0],number=mode==="coins"?selected.n:n;
 return <section aria-label="Top-down dynamic programming simulator">
 {compare&&<label>Problem <select value={mode} onChange={e=>{setMode(e.target.value as MemoMode);setExample(0);setBroken(false);setN(e.target.value==="stairs"?4:6);}}>{modes.map(v=><option key={v}>{v}</option>)}</select></label>}
 <label><input type="checkbox" checked={memo} onChange={e=>setMemo(e.target.checked)}/> Use memoization</label>{" "}
 {(mode==="fibonacci"||mode==="stairs")?<label> n <select value={n} onChange={e=>setN(Number(e.target.value))}>{Array.from({length:9},(_,i)=><option key={i}>{i}</option>)}</select></label>:<label> Input <select value={example} onChange={e=>setExample(Number(e.target.value))}>{examples.map((v,i)=><option key={i} value={i}>{v.label}</option>)}</select></label>}
 {mode==="cache-key"&&<label><input type="checkbox" disabled={!memo} checked={broken} onChange={e=>setBroken(e.target.checked)}/> Omit previous-taken flag from key</label>}
 <TracePlayer key={[mode,memo,n,example,broken].join(":")} frames={memoFrames({mode,n:number,values:selected.values,memo,incompleteKey:broken})} render={frame=><>
 <p role="status">{frame.note}</p><p>Calls: {frame.calls} · Computes: {frame.computes} · Hits: {frame.hits} · Distinct states: {frame.distinct} · Transitions: {frame.transitions} · Peak stack: {frame.peak}</p>
 <h4>Active call stack</h4><div style={{display:"grid",gap:4}}>{frame.stack.map((call,i)=><motion.div initial={false} animate={{opacity:i===frame.stack.length-1?1:0.8}} transition={{duration:reduced?0:0.18}} key={i} style={{padding:6,border:"1px solid currentColor",marginLeft:i*8}}><strong>State {call.state}</strong> · Key {call.key}{call.locals.length>0&&<div>{call.locals.join(" | ")}</div>}</motion.div>)}</div>{!frame.stack.length&&<p>Empty stack</p>}
 {frame.returned!==undefined&&<p>Returned value: {fmt(frame.returned)}</p>}
 <h4>Completed cache entries</h4><table><thead><tr><th>Key</th><th>State that produced value</th><th>Value</th></tr></thead><tbody>{frame.cache.map(entry=><motion.tr initial={reduced?false:{opacity:0}} animate={{opacity:1}} transition={{duration:reduced?0:0.18}} key={entry.key}><td>{entry.key}</td><td>{entry.state}</td><td>{fmt(entry.value)}</td></motion.tr>)}</tbody></table>
 {frame.result!==undefined&&<p>Final result: {fmt(frame.result)}</p>}
 </>}/>
 </section>;
}
