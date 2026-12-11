import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { HeapTree } from "./HeapViews.js";

import { priorityFrames, type Mode } from "./PriorityQueueFrames.js";

export function PriorityQueueSimulator({mode}:{mode:Mode}){
  const [example,setExample]=useState(0);
  const [k,setK]=useState(mode==="stream"||mode==="scoreboard"?3:2);
  const bounded=["kth-max","kth-min","closest","frequent","stream","scoreboard"].includes(mode);
  const max=mode==="closest"?4:mode==="frequent"?3:6;
  return <section aria-label="Priority queue demonstration">
    {(mode==="merge"||mode==="rooms")&&<label>Example <select value={example} onChange={e=>setExample(Number(e.target.value))}><option value={0}>Lesson example</option><option value={1}>{mode==="merge"?"Empty sources":"Back-to-back meetings"}</option><option value={2}>Empty input</option></select></label>}
    {bounded&&<label>k <input type="number" min={1} max={max} value={k} onChange={e=>setK(Math.max(1,Math.min(max,Math.trunc(Number(e.target.value)||1))))}/></label>}
    <TracePlayer key={mode+":"+k+":"+example} frames={priorityFrames(mode,k,example)} render={frame=><>
      <p role="status">{frame.note}</p>
      <p>Size: {frame.heap.length} · Root: {frame.heap[0]?.label??"Empty"}</p>
      <HeapTree values={frame.heap.map(entry=>entry.priority)} active={frame.heap.length?[0]:[]} label="Heap tree with priority keys"/>
      <table aria-label="Heap array"><thead><tr><th>Index</th><th>Priority</th><th>Payload</th><th>Tie-breaker</th></tr></thead><tbody>{frame.heap.map((e,i)=><tr key={e.order}><td>{i}</td><td>{e.priority}</td><td>{e.label}</td><td>{e.order}</td></tr>)}</tbody></table>
      {frame.sources&&<table aria-label="Sorted sources"><thead><tr><th>Source</th><th>Committed</th><th>Unread</th></tr></thead><tbody>{frame.sources.map((row,i)=><tr key={i}><td>{i}</td><td>{row.slice(0,frame.positions?.[i]??0).join(", ")||"—"}</td><td>{row.slice(frame.positions?.[i]??0).join(", ")||"—"}</td></tr>)}</tbody></table>}
      {frame.assignments&&<table aria-label="Meeting assignments"><thead><tr><th>Room</th><th>Start</th><th>End</th></tr></thead><tbody>{frame.assignments.map((a,i)=><tr key={i}><td>{a.room}</td><td>{a.start}</td><td>{a.end}</td></tr>)}</tbody></table>}
      {frame.counts&&<p>{mode==="lazy"?"Authoritative priorities":"Counts"}: {frame.counts.map(([v,n])=>v+": "+n).join(" · ")}</p>}
      {frame.output!==""&&<p>Result: {frame.output}</p>}
    </>}/>
  </section>;
}
