import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

export class BinaryHeap<T> {
  readonly values:T[]=[];
  constructor(private readonly compare:(a:T,b:T)=>number,initial:readonly T[]=[]){
    this.values.push(...initial);
    for(let i=Math.floor(this.values.length/2)-1;i>=0;i--)this.down(i);
  }
  get size(){return this.values.length;}
  peek():T|undefined{return this.values[0];}
  push(value:T){
    const a=this.values;a.push(value);
    let i=a.length-1;
    while(i>0){
      const p=Math.floor((i-1)/2);
      if(this.compare(a[p],a[i])<=0)break;
      [a[p],a[i]]=[a[i],a[p]];i=p;
    }
  }
  pop():T|undefined{
    const a=this.values;
    if(!a.length)return undefined;
    const root=a[0],last=a.pop()!;
    if(a.length){a[0]=last;this.down(0);}
    return root;
  }
  private down(start:number){
    const a=this.values;let i=start;
    while(true){
      let best=i;
      for(const child of [2*i+1,2*i+2])if(child<a.length&&this.compare(a[child],a[best])<0)best=child;
      if(best===i)return;
      [a[i],a[best]]=[a[best],a[i]];i=best;
    }
  }
}

type Mode="priority"|"records"|"negate"|"stones"|"kth-max"|"kth-min"|"closest"|"frequent"|"stream"|"scoreboard";
type Entry={priority:number;label:string;order:number};
type Frame={note:string;heap:Entry[];output:string;counts?:[string,number][];current?:string};
export function priorityFrames(mode:Mode,k=2):Frame[]{
  const frames:Frame[]=[];
  const maximum=["stones","kth-max","closest"].includes(mode);
  const heap=new BinaryHeap<Entry>((a,b)=>(maximum?b.priority-a.priority:a.priority-b.priority)||a.order-b.order);
  let order=0,output="",counts:[string,number][]|undefined,current:string|undefined;
  const record=(note:string)=>frames.push({note,heap:heap.values.map(e=>({...e})),output,counts:counts?.map(([v,n])=>[v,n] as [string,number]),current});
  function push(priority:number,label=String(priority)){
    current=label;heap.push({priority,label,order:order++});record("Push "+label+" (priority "+priority+")");
  }
  function pop(){
    const value=heap.pop();
    record(value?"Pop "+value.label:"Empty heap");
    return value;
  }
  function bounded(priority:number,label=String(priority)){
    push(priority,label);
    if(heap.size>k){const removed=pop();record("Evict worst retained item: "+removed?.label);}
  }
  record("Initialize empty heap");
  if(mode==="priority"||mode==="records"){
    for(const [name,urgency] of [["Ana",3],["Ben",1],["Cyd",2],["Dev",1]] as const)push(urgency,name);
    const served:string[]=[];
    while(heap.size){served.push(pop()!.label);output=served.join(" → ");record("Serve next patient");}
  }else if(mode==="negate"){
    for(const n of [3,1,4,1,5])push(-n,String(n));
    const removed:string[]=[];
    while(heap.size){removed.push(pop()!.label);output=removed.join(", ");record("Decode sign and return original value");}
  }else if(mode==="stones"){
    for(const value of [2,7,4,1,8,1])push(value);
    while(heap.size>1){
      const a=pop()!.priority,b=pop()!.priority;
      record("Smash "+a+" and "+b);
      if(a!==b)push(a-b);
    }
    output=String(heap.peek()?.priority??0);record("Remaining stone weight");
  }else if(mode==="kth-max"||mode==="kth-min"||mode==="scoreboard"||mode==="stream"){
    const input=mode==="stream"?[4,5,8,2,3,5,10,9,4]:mode==="scoreboard"?[7,2,9,4,8,6]:[3,2,1,5,6,4];
    if(mode==="kth-max"){
      for(const n of input)push(n);
      for(let i=1;i<k;i++)pop();
      output=String(heap.peek()?.priority??"");record("Read kth largest at root");
    }else{
      for(const n of input){
        bounded(n);
        output=heap.size===k?String(heap.peek()!.priority):"Not enough values";
        record("Threshold after arrival "+n);
      }
    }
  }else if(mode==="closest"){
    for(const [x,y] of [[1,3],[-2,2],[5,8],[0,1]])bounded(x*x+y*y,"("+x+", "+y+")");
    output=heap.values.map(e=>e.label).join(", ");record("Retained closest points");
  }else{
    const freq=new Map<string,number>();
    for(const n of [1,1,1,2,2,3]){const key=String(n);freq.set(key,(freq.get(key)??0)+1);counts=[...freq];record("Count "+key);}
    for(const [value,count] of freq)bounded(count,value);
    output=heap.values.map(e=>e.label).join(", ");record("Retained most frequent values");
  }
  return frames;
}

function HeapTree({entries}:{entries:Entry[]}){
  const depth=Math.max(1,Math.floor(Math.log2(Math.max(1,entries.length)))+1);
  const position=(i:number)=>{const d=Math.floor(Math.log2(i+1));return [(i+1-2**d+0.5)*480/2**d,30+d*65];};
  return <svg viewBox={"0 0 480 "+(depth*65)} role="img" aria-label="Heap tree with priority keys" style={{width:"100%",maxWidth:600}}>
    {entries.map((_,i)=>{if(!i)return null;const [x,y]=position(i),[px,py]=position(Math.floor((i-1)/2));return <line key={i} x1={px} y1={py} x2={x} y2={y} stroke="currentColor"/>;})}
    {entries.map((e,i)=>{const [x,y]=position(i);return <g key={e.order}><circle cx={x} cy={y} r={22} fill="var(--mf-bg,white)" stroke="currentColor" strokeWidth={i===0?3:1}/><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={12}>{e.priority}</text></g>;})}
  </svg>;
}

export function PriorityQueueSimulator({mode}:{mode:Mode}){
  const [k,setK]=useState(mode==="stream"||mode==="scoreboard"?3:2);
  const bounded=["kth-max","kth-min","closest","frequent","stream","scoreboard"].includes(mode);
  const max=mode==="closest"?4:mode==="frequent"?3:6;
  return <section aria-label="Priority queue demonstration">
    {bounded&&<label>k <input type="number" min={1} max={max} value={k} onChange={e=>setK(Math.max(1,Math.min(max,Math.trunc(Number(e.target.value)||1))))}/></label>}
    <TracePlayer key={mode+":"+k} frames={priorityFrames(mode,k)} render={frame=><>
      <p role="status">{frame.note}</p>
      <p>Size: {frame.heap.length} · Root: {frame.heap[0]?.label??"Empty"}</p>
      <HeapTree entries={frame.heap}/>
      <table aria-label="Heap array"><thead><tr><th>Index</th><th>Priority</th><th>Payload</th><th>Tie-breaker</th></tr></thead><tbody>{frame.heap.map((e,i)=><tr key={e.order}><td>{i}</td><td>{e.priority}</td><td>{e.label}</td><td>{e.order}</td></tr>)}</tbody></table>
      {frame.counts&&<p>Counts: {frame.counts.map(([v,n])=>v+": "+n).join(" · ")}</p>}
      {frame.output!==""&&<p>Result: {frame.output}</p>}
    </>}/>
  </section>;
}
