import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { queuePatternFrames, type Mode, type Frame } from "./QueuePatternFrames.js";

function Ring({frame}:{frame:Frame}){
  return <svg viewBox="0 0 260 220" role="img" aria-label="Circular buffer slots" style={{width:"100%",maxWidth:320}}>
    <circle cx={130} cy={110} r={72} fill="none" stroke="currentColor" strokeDasharray="4 5"/>
    {frame.slots.map((value,i)=>{const a=i*Math.PI/3-Math.PI/2,x=130+72*Math.cos(a),y=110+72*Math.sin(a);return <g key={i}><circle cx={x} cy={y} r={23} fill="var(--mf-bg,white)" stroke="currentColor" strokeWidth={i===frame.front?3:1}/><text x={x} y={y-3} fill="currentColor" textAnchor="middle" fontSize={13}>{value??"—"}</text><text x={x} y={y+12} fill="currentColor" textAnchor="middle" fontSize={10}>{i}</text></g>;})}
    <text x={130} y={106} fill="currentColor" textAnchor="middle" fontSize={12}>front: {frame.front}</text>
    <text x={130} y={124} fill="currentColor" textAnchor="middle" fontSize={12}>size: {frame.size}</text>
  </svg>;
}
export function QueuePatternSimulator({mode}:{mode:Mode}){
  const [variant,setVariant]=useState(false);
  const [k,setK]=useState(3);
  const toggle=mode==="array-queue"?"Advance front without reusing slots":mode==="linked-queue"?"Broken: leave dangling tail":mode==="two-stacks"?"Broken: transfer on every pop":mode==="recent"?"Include a long gap":"";
  return <section aria-label="Queue pattern simulation">
    {toggle&&<label><input type="checkbox" checked={variant} onChange={e=>setVariant(e.target.checked)}/>{toggle}</label>}
    {mode==="average"&&<label>Window size <input type="number" min={1} max={5} value={k} onChange={e=>setK(Math.max(1,Math.min(5,Math.trunc(Number(e.target.value)||1))))}/></label>}
    <TracePlayer key={mode+String(variant)+k} frames={queuePatternFrames(mode,variant,k)} render={frame=><>
      <p role="status">{frame.note}</p>
      {mode==="ring"&&<><Ring frame={frame}/><p>Next write: ({frame.front} + {frame.size}) % 6 = {(frame.front+frame.size)%6} · {frame.size===6?"Full":frame.size===0?"Empty":"Available"}</p></>}
      {(mode==="ring"||mode==="array-queue")&&<><p>Front: {frame.front} · Size: {frame.size} · Slot writes: {frame.moves}</p><div aria-label="Physical slots" style={{display:"flex",flexWrap:"wrap",gap:6}}>{frame.slots.map((v,i)=><code key={i} style={{padding:8,border:"1px solid currentColor"}}>{i}: {v??"—"}</code>)}</div></>}
      {mode==="linked-queue"&&<><p>Head: {frame.head??"null"} · Tail: {frame.tail??"null"}</p><table><thead><tr><th>Identity</th><th>Value</th><th>Next</th></tr></thead><tbody>{frame.nodes.map((n,i)=><tr key={i}><td>{i}</td><td>{n.value}</td><td>{n.next??"null"}</td></tr>)}</tbody></table></>}
      {mode==="two-stacks"?<><p>In stack (bottom → top): {frame.incoming.join(" → ")||"Empty"}</p><p>Out stack (bottom → top): {frame.outgoing.join(" → ")||"Empty"}</p><p>Primitive stack operations: {frame.moves}</p></>:<p>Queue (front → rear): {frame.queue.join(" → ")||"Empty"}</p>}
      {mode==="recent"&&frame.cutoff!==undefined&&<p>Inclusive interval: [{frame.cutoff}, {frame.cutoff+3000}]</p>}
      {mode==="average"&&<p>Running sum: {frame.sum} · Current count: {frame.queue.length} · Capacity: {k}</p>}
      {frame.result!==""&&<p>Last result: {frame.result}</p>}
    </>}/>
  </section>;
}
