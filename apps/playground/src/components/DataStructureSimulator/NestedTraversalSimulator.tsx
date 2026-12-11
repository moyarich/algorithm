import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { nestedFrames, label, type Nested } from "./NestedTraversalFrames.js";
import { gridBfsFrames, type Cell } from "./GridBfsFrames.js";

const input: Nested[]=[1,[2,3],[4,[5]],6];
const boards=[
  {label:"Reachable",grid:[[0,0,0,1,0],[1,1,0,1,0],[0,0,0,0,0],[0,1,1,1,0]]},
  {label:"Walled",grid:[[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0]]},
  {label:"Start is goal",grid:[[0]]},
];
export function NestedTraversalSimulator({mode}:{mode:"flatten"|"levels"|"grid"}){
  const [broken,setBroken]=useState(false);
  const [index,setIndex]=useState(0);
  const [strategy,setStrategy]=useState<"recursive"|"stack">("recursive");
  if(mode==="grid"){
    const board=boards[index];
    return <section aria-label="Grid breadth-first search">
      <label>Grid <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{boards.map((b,i)=><option key={b.label} value={i}>{b.label}</option>)}</select></label>
      <TracePlayer key={index} frames={gridBfsFrames(board.grid)} render={frame=><>
        <p role="status">{frame.note}</p>
        <table aria-label="Grid distances"><tbody>{board.grid.map((row,r)=><tr key={r}>{row.map((wall,c)=>{
          const same=(cell?:Cell)=>cell?.[0]===r&&cell?.[1]===c;
          const onPath=frame.path.some(same);
          return <td key={c} style={{padding:12,textAlign:"center",border:same(frame.active)||same(frame.probe)?"2px solid currentColor":"1px solid currentColor",background:onPath?"var(--mf-accent,#667eea)":wall?"var(--mf-soft,#888)":undefined}}>{wall?"Wall":frame.distances[r][c]<0?"—":frame.distances[r][c]}</td>;
        })}</tr>)}</tbody></table>
        <p>Queue: {frame.queue.map(cell=>"("+cell.join(", ")+")").join(" → ")||"Empty"}</p>
        {frame.probe&&<p>Probe: ({frame.probe.join(", ")})</p>}
        {frame.result!==undefined&&<p>Shortest distance: {frame.result}</p>}
      </>}/>
    </section>;
  }
  return <section aria-label="Nested traversal">
    <p>Input: <code>{label(input)}</code></p>
    {mode==="flatten"?<label>Implementation <select value={strategy} onChange={e=>setStrategy(e.target.value==="stack"?"stack":"recursive")}><option value="recursive">Recursive call stack</option><option value="stack">Explicit application stack</option></select></label>:<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/> Broken: recompute queue length during level</label>}
    <TracePlayer key={mode+strategy+String(broken)} frames={nestedFrames(input,mode==="levels"?"queue":strategy,broken)} render={frame=><>
      <p role="status">{frame.note}</p>
      <p>{mode==="levels"?"Queue (front first)":"Stack (top last)"}: {frame.pending.join(" → ")||"Empty"} · Entries: {frame.pending.length}</p>
      {frame.boundary!==undefined&&<p>Original level items remaining: {frame.boundary}</p>}
      {mode==="levels"?<><p>Current group: {JSON.stringify(frame.current)}</p><p>Completed groups: {JSON.stringify(frame.groups)}</p></>:<p>Output: {JSON.stringify(frame.output)}</p>}
    </>}/>
  </section>;
}
