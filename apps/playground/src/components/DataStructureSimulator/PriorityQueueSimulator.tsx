import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { BinaryHeap } from "./BinaryHeap.js";

type Mode="merge"|"rooms"|"lazy"|"priority"|"records"|"negate"|"stones"|"kth-max"|"kth-min"|"closest"|"frequent"|"stream"|"scoreboard";
type Entry={priority:number;label:string;order:number;source?:number;offset?:number};
type Frame={note:string;heap:Entry[];output:string;counts?:[string,number][];current?:string;sources?:number[][];positions?:number[];assignments?:{room:number;start:number;end:number}[]};
export function priorityFrames(mode:Mode,k=2,example=0):Frame[]{
  const frames:Frame[]=[];
  const maximum=["stones","kth-max","closest"].includes(mode);
  const heap=new BinaryHeap<Entry>((a,b)=>(maximum?b.priority-a.priority:a.priority-b.priority)||a.order-b.order);
  let order=0,output="",counts:[string,number][]|undefined,current:string|undefined;
  let sources:number[][]|undefined,positions:number[]|undefined,assignments:{room:number;start:number;end:number}[]|undefined;
  const record=(note:string)=>frames.push({note,heap:heap.values.map(e=>({...e})),output,counts:counts?.map(([v,n])=>[v,n] as [string,number]),current,sources:sources?.map(row=>[...row]),positions:positions&&[...positions],assignments:assignments?.map(a=>({...a}))});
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
  if(mode==="merge"){
    sources=example===1?[[],[1,2],[]]:example===2?[]:[[1,4,5],[1,3,4],[2,6]];
    positions=sources.map(()=>0);
    const appendFront=(source:number)=>{
      const offset=positions![source],value=sources![source][offset];
      if(value===undefined)return;
      heap.push({priority:value,label:"L"+source+"["+offset+"]",order:source,source,offset});
      record("Insert frontier of list "+source);
    };
    sources.forEach((_,i)=>appendFront(i));
    const committed:number[]=[];
    while(heap.size){
      const node=heap.pop()!,source=node.source!;
      record("Remove frontier "+node.label+" with value "+node.priority);
      committed.push(node.priority);positions[source]++;
      output=committed.join(", ");record("Attach node "+node.label+" to output tail");
      appendFront(source);
    }
    output="["+committed.join(", ")+"]";record("All sources exhausted");
  }else if(mode==="rooms"){
    const meetings=example===1?[[0,5],[5,10],[10,15]]:example===2?[]:[[0,30],[5,10],[15,20],[10,15]];
    assignments=[];
    meetings.sort((a,b)=>a[0]-b[0]);
    let allocated=0;
    for(const [start,end] of meetings){
      current="["+start+", "+end+"]";record("Inspect next meeting "+current);
      const earliest=heap.peek();
      let room:number;
      if(earliest&&earliest.priority<=start){room=heap.pop()!.order;record("Reuse room "+room);}
      else{room=++allocated;record("Allocate room "+room);}
      heap.push({priority:end,label:"Room "+room,order:room});
      assignments.push({room,start,end});output=String(allocated);record("Room "+room+" available at "+end);
    }
    output=String(allocated);record("Total rooms allocated");
  }else if(mode==="lazy"){
    const best=new Map<string,number>();
    for(const [name,priority] of [["B",4],["D",6],["B",3],["D",4]] as const){
      best.set(name,priority);counts=[...best];push(priority,name);
    }
    const accepted:string[]=[];
    while(heap.size){
      const item=pop()!;
      if(item.priority!==best.get(item.label)){record("Skip stale "+item.label+" at "+item.priority);continue;}
      accepted.push(item.label+":"+item.priority);output=accepted.join(", ");record("Accept current candidate");
    }
  }else if(mode==="priority"||mode==="records"){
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
      <HeapTree entries={frame.heap}/>
      <table aria-label="Heap array"><thead><tr><th>Index</th><th>Priority</th><th>Payload</th><th>Tie-breaker</th></tr></thead><tbody>{frame.heap.map((e,i)=><tr key={e.order}><td>{i}</td><td>{e.priority}</td><td>{e.label}</td><td>{e.order}</td></tr>)}</tbody></table>
      {frame.sources&&<table aria-label="Sorted sources"><thead><tr><th>Source</th><th>Committed</th><th>Unread</th></tr></thead><tbody>{frame.sources.map((row,i)=><tr key={i}><td>{i}</td><td>{row.slice(0,frame.positions?.[i]??0).join(", ")||"—"}</td><td>{row.slice(frame.positions?.[i]??0).join(", ")||"—"}</td></tr>)}</tbody></table>}
      {frame.assignments&&<table aria-label="Meeting assignments"><thead><tr><th>Room</th><th>Start</th><th>End</th></tr></thead><tbody>{frame.assignments.map((a,i)=><tr key={i}><td>{a.room}</td><td>{a.start}</td><td>{a.end}</td></tr>)}</tbody></table>}
      {frame.counts&&<p>{mode==="lazy"?"Authoritative priorities":"Counts"}: {frame.counts.map(([v,n])=>v+": "+n).join(" · ")}</p>}
      {frame.output!==""&&<p>Result: {frame.output}</p>}
    </>}/>
  </section>;
}
