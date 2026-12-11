import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { recursionExampleFrames, type Mode } from "./RecursionExampleFrames.js";

export function RecursionExamples({mode}:{mode:Mode}){
  const [n,setN]=useState(mode==="binary"?20:mode==="overflow"?5:4);
  const [optimized,setOptimized]=useState(false);
  const fixed=mode==="ordinary"||mode==="slice"||mode==="index"||mode==="overflow";
  return <section aria-label="Recursion example">
    {!fixed&&<label>{mode==="binary"?"Search target":"Input"} <input type="number" min={0} max={mode==="binary"?32:10} value={n} onChange={e=>setN(Math.max(0,Math.min(mode==="binary"?32:10,Math.trunc(Number(e.target.value)||0))))}/></label>}
    {mode==="tail"&&<label><input type="checkbox" checked={optimized} onChange={e=>setOptimized(e.target.checked)}/> Model a runtime with tail-call optimization</label>}
    {mode==="binary"&&<p>Sorted input: 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30</p>}
    <TracePlayer key={mode+n+String(optimized)} frames={recursionExampleFrames(mode,n,optimized)} render={frame=><>
      <p role="status">{frame.note}</p><p>Calls: {frame.calls} · Live frames: {frame.stack.length} · Peak frames: {frame.peak}{mode==="slice"||mode==="index"?" · Elements copied: "+frame.copied:""}</p>
      <ol aria-label="Call stack">{frame.stack.map((label,i)=><li key={i}><code>{label}</code></li>)}</ol>
      {frame.result!==undefined&&<p>Returned value: {frame.result}</p>}
    </>}/>
  </section>;
}
