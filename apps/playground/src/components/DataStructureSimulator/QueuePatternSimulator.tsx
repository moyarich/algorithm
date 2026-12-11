import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Mode = "array-queue" | "ring" | "linked-queue" | "two-stacks" | "recent" | "average" | "deque";
type Node = { value: string; next: number | null };
type Frame = {
  note: string; queue: string[]; slots: (string|null)[]; front: number; size: number;
  incoming: string[]; outgoing: string[]; moves: number; nodes: Node[];
  head: number|null; tail: number|null; result: string; cutoff?: number; sum: number;
};
export function queuePatternFrames(mode:Mode, variant=false,k=3):Frame[]{
  const frames:Frame[]=[],queue:string[]=[],incoming:string[]=[],outgoing:string[]=[],nodes:Node[]=[];
  const slots:(string|null)[]=mode==="ring"?Array(6).fill(null):[];
  let front=0,size=0,moves=0,head:number|null=null,tail:number|null=null,result="",sum=0,cutoff:number|undefined;
  const record=(note:string)=>frames.push({note,queue:[...queue],slots:[...slots],front,size,incoming:[...incoming],outgoing:[...outgoing],moves,nodes:nodes.map(n=>({...n})),head,tail,result,cutoff,sum});
  record("Initialize empty structure");
  if(mode==="array-queue"||mode==="ring"){
    const ops=["A","B","C","D","-","-","E","F","G","H","I","-","-","-","-","-","-","-"];
    for(const op of ops){
      if(op==="-"){
        if(!size){record("Empty queue");continue;}
        const index=mode==="array-queue"&&!variant?0:front;
        result=slots[index]!;
        if(mode==="array-queue"&&!variant){
          for(let i=0;i<size-1;i++){slots[i]=slots[i+1];moves++;record("Shift slot "+(i+1)+" to "+i);}
          slots.pop();
        }else{
          slots[index]=null;
          front=mode==="ring"?(front+1)%6:front+1;
        }
        size--;queue.shift();record("Dequeue "+result+"; front = "+front);
      }else{
        if(mode==="ring"&&size===6){record("Full: refuse "+op);continue;}
        const index=mode==="ring"?(front+size)%6:slots.length;
        slots[index]=op;size++;queue.push(op);moves++;
        record(mode==="ring"?"Write "+op+" at ("+front+" + "+(size-1)+") % 6 = "+index:"Append "+op+" at slot "+index);
      }
    }
  }else if(mode==="linked-queue"){
    for(const op of ["A","B","-","-","C","-"]){
      if(op==="-"){
        if(head===null){record("Empty queue");continue;}
        result=nodes[head].value;head=nodes[head].next;moves++;queue.shift();record("Advance head");
        if(head===null){if(!variant){tail=null;moves++;record("Clear tail when the last item leaves");}else record("Bug: tail still points to removed node");}
      }else{
        const id=nodes.length;nodes.push({value:op,next:null});record("Allocate node #"+id);
        if(tail===null){head=id;moves++;}else{nodes[tail].next=id;moves++;}
        tail=id;moves++;
        if(head!==null)queue.push(op);
        record(head===null?"Bug: new node unreachable from head":"Enqueue "+op);
      }
    }
  }else if(mode==="two-stacks"){
    for(const op of ["1","2","3","-","4","-","-","-"]){
      if(op!=="-"){incoming.push(op);moves++;record("Push "+op+" to in_stack");continue;}
      if(variant||!outgoing.length){
        while(incoming.length){const item=incoming.pop()!;outgoing.push(item);moves+=2;record("Transfer "+item+" to out_stack");}
      }
      result=outgoing.pop()??"Empty";if(result!=="Empty")moves++;record("Pop "+result+" from out_stack");
    }
  }else if(mode==="recent"){
    for(const t of variant?[1,100,3001,3002,10000]:[1,100,3001,3002]){
      cutoff=t-3000;queue.push(String(t));record("ping("+t+"); inclusive window begins at "+cutoff);
      while(queue.length&&Number(queue[0])<cutoff){const expired=queue.shift();record("Expire "+expired);}
      result=String(queue.length);record("Return "+result+" live calls");
    }
  }else if(mode==="average"){
    for(const value of [1,10,3,5,9]){
      queue.push(String(value));sum+=value;record("Add "+value+" to running sum");
      if(queue.length>k){const removed=Number(queue.shift());sum-=removed;record("Evict "+removed+" and subtract it");}
      result=String(Number((sum/queue.length).toFixed(3)));record(sum+" / "+queue.length+" = "+result);
    }
  }else{
    queue.push("A","B");record("Deque: append A and B");
    queue.unshift("C");record("Deque: append left C");
    result=queue.pop()!;record("Deque: pop right "+result);
    queue.push("D");record("Stack: push D");
    result=queue.pop()!;record("Stack: pop "+result);
    queue.push("E");record("Queue: enqueue E");
    result=queue.shift()!;record("Queue: dequeue "+result);
  }
  record("Finished");return frames;
}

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
