import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Mode = "ordinary" | "iterative" | "overflow" | "slice" | "index" | "binary" | "tail";
type Frame = { note: string; stack: string[]; calls: number; peak: number; copied: number; result?: number };
export function recursionExampleFrames(mode: Mode, n: number, optimized=false): Frame[] {
  const frames: Frame[] = [], stack: string[] = [];
  let calls=0, peak=0, copied=0;
  const record=(note:string,result?:number)=>frames.push({note,stack:[...stack],calls,peak,copied,result});
  const enter=(label:string)=>{stack.push(label);calls++;peak=Math.max(peak,stack.length);record("Enter "+label);};
  const leave=(value:number)=>{const label=stack.pop();record(label+" returns "+value,value);return value;};
  if(mode==="ordinary"){
    enter("checkout: subtotal = 100");enter("tax(100)");const tax=leave(8);record("Resume checkout with tax = "+tax);leave(100+tax);
  }else if(mode==="iterative"){
    enter("factorial_iterative");let acc=1;
    for(let i=1;i<=n;i++){acc*=i;record("Multiply by "+i+": accumulator = "+acc);}
    leave(acc);
  }else if(mode==="overflow"){
    for(let i=0;i<8;i++)enter("f("+ (n-2*i)+")");
    record("Demonstration stopped: odd inputs never reach zero");
  }else if(mode==="slice"||mode==="index"){
    const values=[12,7,25,9];
    function sum(i:number):number{
      enter(mode==="slice"?"sum(["+values.slice(i).join(", ")+"])":"sum(arr, "+i+")");
      if(i===values.length)return leave(0);
      if(mode==="slice"){copied+=values.length-i-1;record("Copy remaining "+(values.length-i-1)+" elements");}
      const rest=sum(i+1);return leave(values[i]+rest);
    }
    sum(0);
  }else if(mode==="binary"){
    const values=Array.from({length:16},(_,i)=>i*2);
    function search(lo:number,hi:number):number{
      enter("search("+lo+", "+hi+")");
      if(lo>hi)return leave(-1);
      const mid=Math.floor((lo+hi)/2);record("Compare "+values[mid]+" with "+n);
      if(values[mid]===n)return leave(mid);
      return leave(values[mid]<n?search(mid+1,hi):search(lo,mid-1));
    }
    search(0,values.length-1);
  }else{
    function tail(k:number,acc:number):number{
      if(optimized&&stack.length){stack[0]="tail("+k+", "+acc+")";calls++;record("Reuse frame: "+stack[0]);}
      else enter("tail("+k+", "+acc+")");
      if(k===0)return leave(acc);
      const result=tail(k-1,acc*k);
      return optimized?result:leave(result);
    }
    tail(n,1);
  }
  return frames;
}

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
