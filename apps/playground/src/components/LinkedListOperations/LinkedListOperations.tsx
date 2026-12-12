import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { pointerFrames, type Mode } from "./PointerFrames.js";
import { ListChain, ListNodeTable, ListFlow } from "./ListViews.js";

const carriages=["Food","Mail","Wood"];
const cases=[
  {label:"Middle",values:carriages,target:"Mail"},
  {label:"Empty",values:[],target:"Mail"},
  {label:"Single",values:["Food"],target:"Food"},
  {label:"First",values:carriages,target:"Food"},
  {label:"Last",values:carriages,target:"Wood"},
  {label:"Absent",values:carriages,target:"Tools"},
];
export function LinkedListOperations({mode}:{mode:Mode}){
  const [index,setIndex]=useState(0);
  const [broken,setBroken]=useState(false);
  const [n,setN]=useState(mode==="sublist"?4:3);
  const [m,setM]=useState(2);
  const selectable=mode==="delete"||mode==="append";
  const values=mode==="merge"?["09:01","09:04","09:09","09:02","09:06","09:07"]:mode==="palindrome"?(index===0?["SFO","DEN","JFK","DEN","SFO"]:["SFO","DEN","JFK"]):mode==="sublist"?["Depot","Elm","Oak","Pine","Main"]:mode==="remove-all"?(index===1?["Mail","Mail","Mail"]:["Mail","Wood","Mail","Steel","Mail"]):mode==="dedupe"?["21","21","22","23","23"]:mode==="cycle"?["Ana","Ben","Cyd","Dev"]:mode==="nth"?["shop","blog","news","docs","mail"]:selectable?cases[index].values:carriages;
  const target=mode==="remove-all"?"Mail":cases[index].target;
  return <section aria-label="Linked list pointer simulation">
    {selectable&&<label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{cases.map((c,i)=><option key={c.label} value={i}>{c.label}</option>)}</select></label>}
    {mode==="remove-all"&&<label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}><option value={0}>Mixed values</option><option value={1}>All matching</option></select></label>}
    {["insert-after","delete","cycle","reverse-bug"].includes(mode)&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/>{mode==="cycle"?"Create cycle":"Broken variant"}</label>}
    {mode==="palindrome"&&<label>Booking <select value={index} onChange={e=>setIndex(Number(e.target.value))}><option value={0}>Round trip</option><option value={1}>One way</option></select></label>}
    {mode==="sublist"&&<><label>From <input type="number" min={1} max={n} value={m} onChange={e=>setM(Math.max(1,Math.min(n,Math.trunc(Number(e.target.value)||1))))}/></label><label>Through <input type="number" min={m} max={5} value={n} onChange={e=>setN(Math.max(m,Math.min(5,Math.trunc(Number(e.target.value)||m))))}/></label></>}
    {mode==="nth"&&<label>Offset <input type="number" min={1} max={5} value={n} onChange={e=>setN(Math.max(1,Math.min(5,Math.trunc(Number(e.target.value)||1))))}/></label>}
    <TracePlayer key={mode+index+String(broken)+n+":"+m} frames={pointerFrames(mode,values,target,broken,n,m)} render={frame=><>
      <p role="status">{frame.phase}: {frame.note}</p><p>Head: {frame.head??"None"} · Reference writes: {frame.writes}</p>
      <p>{Object.entries(frame.pointers).map(([name,id])=>name+" = "+(id??"None")).join(" · ")}</p>
      <ListFlow nodes={frame.nodes} refs={{...frame.pointers,head:frame.head}}/>
      <ListNodeTable nodes={frame.nodes}/>
      <ListChain nodes={frame.nodes} head={frame.head}/>
    </>}/>
  </section>;
}
