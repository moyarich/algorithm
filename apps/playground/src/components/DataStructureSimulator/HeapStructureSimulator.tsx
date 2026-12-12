import { useState } from "react";
import { HeapTree, HeapArray } from "./HeapViews.js";

type Mode="order"|"property"|"bst"|"shape"|"height"|"indices"|"peek"|"cost";
export function HeapStructureSimulator({mode}:{mode:Mode}){
  const [index,setIndex]=useState(2);
  const [size,setSize]=useState(7);
  const [n,setN]=useState(1000);
  const [k,setK]=useState(10);
  const diagram=(title:string,values:(number|string|null)[],active:number[]=[]) => <div><h4>{title}</h4><HeapTree values={values} active={active} indexed/><HeapArray values={values} active={active}/></div>;
  if(mode==="order")return <>{diagram("Min-heap",[1,3,2,7,4,5],[0])}{diagram("Max-heap",[9,7,8,3,6,5],[0])}</>;
  if(mode==="property")return <>{diagram("One nondecreasing path; siblings need not be ordered",[1,10,2,11,12,3,4],[0,2,5])}</>;
  if(mode==="bst")return <>{diagram("Binary search tree",[5,3,8,1,4,7,9])}{diagram("Min-heap",[1,3,2,5,4,8,7])}</>;
  if(mode==="shape")return <>{diagram("Complete",Array(5).fill("●"))}{diagram("Not complete: a missing position",["●","●","●","●","●",null,"●"],[5])}</>;
  if(mode==="peek")return <>{diagram("Peek reads index 0 without changing the array",[1,3,2,7,4],[0])}</>;
  if(mode==="cost"){
    const sort=n*Math.log2(n),bounded=n*Math.log2(k+1),scale=Math.max(sort,bounded,1);
    return <section aria-label="Heap work growth comparison"><p><label>n <input type="number" min={1} max={1000000} value={n} onChange={e=>{const next=Math.max(1,Math.min(1000000,Math.trunc(Number(e.target.value)||1)));setN(next);setK(old=>Math.min(old,next));}}/></label></p><p><label>k <input type="number" min={1} max={n} value={k} onChange={e=>setK(Math.max(1,Math.min(n,Math.trunc(Number(e.target.value)||1))))}/></label></p>
    {[["Sort: n × log₂ n",sort],["Bounded heap: n × log₂(k+1)",bounded]].map(([name,value])=><div key={name}><p>{name}: {Math.round(Number(value)).toLocaleString()}</p><div style={{height:16,width:(100*Number(value)/scale)+"%",background:"var(--mf-accent,#667eea)"}}/></div>)}
    <p>Illustrative growth terms, not measured timings. The k+1 term also covers k=1.</p></section>;
  }
  const values=Array.from({length:size},(_,i)=>i+1),selected=Math.min(index,size-1),parent=selected===0?null:Math.floor((selected-1)/2),left=2*selected+1,right=left+1;
  return <section aria-label="Complete tree index exploration">
    <label>Node count <input type="number" min={1} max={15} value={size} onChange={e=>setSize(Math.max(1,Math.min(15,Math.trunc(Number(e.target.value)||1))))}/></label>
    <p>Height: {Math.floor(Math.log2(size))} edges</p>
    {mode==="indices"&&<label>Selected index <select value={selected} onChange={e=>setIndex(Number(e.target.value))}>{values.map((_,i)=><option key={i}>{i}</option>)}</select></label>}
    {diagram("Complete tree",values,mode==="indices"?[selected,...(parent===null?[]:[parent]),left,right]:[])}
    {mode==="indices"&&<p>Index {selected} · Parent: {parent??"none"} · Left: {left<size?left:"none"} · Right: {right<size?right:"none"}</p>}
  </section>;
}
