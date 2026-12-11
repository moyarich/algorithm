import { useState } from "react";

const goals = [
  "Explain linked lists and arrays",
  "Trace pointer changes step by step",
  "Explain traversal, insertion, removal and search",
  "Derive operation complexity and justify it",
  "Choose a structure for a workload",
  "Recognize the five pointer patterns",
];

export function LinkedListAssessment({mode}:{mode:"insertion-cost"|"checklist"}){
  const [size,setSize]=useState(1000);
  const [position,setPosition]=useState(500);
  const [held,setHeld]=useState(false);
  const [checked,setChecked]=useState<string[]>([]);
  if(mode==="checklist")return <section aria-label="Self-assessment">
    {goals.map(goal=><p key={goal}><label><input type="checkbox" checked={checked.includes(goal)} onChange={e=>setChecked(previous=>e.target.checked?[...previous,goal]:previous.filter(item=>item!==goal))}/>{" "}{goal}</label></p>)}
    <p role="status">{checked.length} of {goals.length} skills marked confident.</p>
    <button type="button" onClick={()=>setChecked([])}>Reset</button>
  </section>;
  const shifts=size-position+1;
  const hops=held?0:Math.max(0,position-2);
  const writes=2;
  return <section aria-label="Insertion cost comparison">
    <p><label>Existing items <input type="number" min={1} max={10000} value={size} onChange={e=>{const n=Math.max(1,Math.min(10000,Math.trunc(Number(e.target.value)||1)));setSize(n);setPosition(p=>Math.min(p,n+1));}}/></label></p>
    <p><label>Insert at position (1-based) <input type="number" min={1} max={size+1} value={position} onChange={e=>setPosition(Math.max(1,Math.min(size+1,Math.trunc(Number(e.target.value)||1))))}/></label></p>
    <p><label><input type="checkbox" checked={held} onChange={e=>setHeld(e.target.checked)}/> Required predecessor already held</label></p>
    <table><thead><tr><th>Work</th><th>Array (capacity available)</th><th>Singly linked list</th></tr></thead><tbody><tr><th>Existing items shifted</th><td>{shifts}</td><td>0</td></tr><tr><th>Reference hops</th><td>0</td><td>{hops}</td></tr><tr><th>Insertion writes</th><td>{shifts+1}</td><td>{writes}</td></tr></tbody></table>
    <p>Array writes and pointer hops are different operations. Counts alone do not establish which implementation is faster; allocation, caching and capacity also matter.</p>
  </section>;
}
