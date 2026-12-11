import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { stackPatternFrames, type Mode } from "./StackPatternFrames.js";

const examples: Record<Mode, {label:string;input:string[]}[]> = {
  "array-stack":[{label:"Grow past four slots",input:["4","7","2","9","5","pop","pop","pop","pop","pop","pop"]}],
  "linked-stack":[{label:"Push and pop",input:["4","7","2","pop","pop","pop","pop"]}],
  parentheses:[{label:"Balanced",input:[..."([{}])"]},{label:"Wrong nesting",input:[..."([)]"]},{label:"Unclosed opener",input:[..."(()"]},{label:"Unexpected closer",input:[...")("]}],
  rpn:[{label:"Addition and multiplication",input:["2","1","+","3","*"]},{label:"Operand order",input:["3","4","-"]},{label:"Truncate division toward zero",input:["-7","3","/"]}],
  "min-stack":[{label:"Duplicate minimums",input:["5","3","7","3","pop","min","pop","min","pop","min"]}],
  temperatures:[{label:"Mixed temperatures",input:["73","74","75","71","69","72","76","73"]},{label:"Increasing",input:["60","65","70","75"]},{label:"Decreasing",input:["75","70","65","60"]},{label:"Equal temperatures",input:["70","70","71"]}],
};
export function StackPatternSimulator({mode}:{mode:Mode}){
  const [index,setIndex]=useState(0);
  const [broken,setBroken]=useState(false);
  const example=examples[mode][index];
  return <section aria-label="Stack pattern simulator">
    {examples[mode].length>1&&<label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{examples[mode].map((item,i)=><option key={item.label} value={i}>{item.label}</option>)}</select></label>}
    {(mode==="min-stack"||mode==="rpn")&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/>{mode==="min-stack"?"Broken strict < comparison":"Reverse operand order (broken)"}</label>}
    <TracePlayer key={mode+index+String(broken)} frames={stackPatternFrames(mode,example.input,broken)} render={frame=><>
      <p role="status">{frame.note}</p>
      <div aria-label="Input sequence" style={{display:"flex",flexWrap:"wrap",gap:6}}>{frame.input.map((token,i)=><code key={i} style={{padding:6,border:i===frame.cursor?"2px solid currentColor":"1px solid currentColor",fontWeight:i===frame.cursor?700:400}}>{token}</code>)}</div>
      <p>Stack (bottom → top): {frame.stack.join(" → ")||"Empty"}</p>
      {mode==="array-stack"&&<><p>Size: {frame.stack.length} · Capacity: {frame.capacity} · Writes: {frame.writes}</p><div style={{display:"flex",gap:4,flexWrap:"wrap"}}>{Array.from({length:frame.capacity??0},(_,i)=><code key={i} style={{padding:8,border:"1px solid currentColor"}}>{frame.stack[i]??"—"}</code>)}</div></>}
      {mode==="linked-stack"&&<p>Reference writes: {frame.writes}</p>}
      <p>{mode==="min-stack"?"Minimum stack":mode==="temperatures"?"Resolved index pairs":mode==="parentheses"?"Matched pairs":mode==="array-stack"?"New block during copy":mode==="linked-stack"?"Allocated nodes":"Auxiliary state"}: {frame.auxiliary.join(" · ")||"Empty"}</p>
      {mode==="temperatures"&&<div aria-label="Temperature chart" style={{display:"flex",alignItems:"end",gap:6,minHeight:110}}>{frame.input.map((v,i)=><div key={i} style={{textAlign:"center",flex:1}}><div style={{height:Number(v),background:frame.stack.includes(String(i))?"var(--mf-accent,#667eea)":"var(--mf-soft,#999)",border:i===frame.cursor?"2px solid currentColor":"1px solid currentColor"}}/><small>{v}</small></div>)}</div>}
      {frame.output!==""&&<p>Result: {frame.output}</p>}
    </>}/>
  </section>;
}
