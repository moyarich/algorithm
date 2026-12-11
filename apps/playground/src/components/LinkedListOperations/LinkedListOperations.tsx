import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Mode = "merge" | "palindrome" | "sublist" | "append" | "insert-after" | "delete" | "remove-all" | "dedupe" | "cycle" | "nth" | "reverse-bug";
type Link = number | null;
type Node = { value: string; next: Link };
type Frame = { nodes: Node[]; head: Link; pointers: Record<string,Link>; note: string; writes: number; phase: string };
const songs=["Sunrise","Neon","Drift"];
const cases=[
  {label:"Middle",values:songs,target:"Neon"},
  {label:"Empty",values:[],target:"Neon"},
  {label:"Single",values:["Sunrise"],target:"Sunrise"},
  {label:"First",values:songs,target:"Sunrise"},
  {label:"Last",values:songs,target:"Drift"},
  {label:"Absent",values:songs,target:"Not Like Us"},
];
export function pointerFrames(mode:Mode,values:string[],target:string,broken=false,n=3,m=2):Frame[]{
  const nodes:Node[]=values.map((value,i)=>({value,next:i+1<values.length?i+1:null}));
  let head:Link=nodes.length?0:null,writes=0,phase="Setup";
  const pointers:Record<string,Link>={};
  const frames:Frame[]=[];
  const record=(note:string)=>frames.push({nodes:nodes.map(node=>({...node})),head,pointers:{...pointers},note,writes,phase});
  const next=(id:Link):Link=>id===null?null:nodes[id].next;
  const link=(id:Link,to:Link)=>{if(id===null)head=to;else nodes[id].next=to;writes++;record((id===null?"head":"node "+id+".next")+" ← "+(to??"None"));};
  const create=(value:string)=>{const id=nodes.length;nodes.push({value,next:null});pointers.new=id;record("Allocate "+value);return id;};
  if(mode==="cycle"&&broken&&nodes.length>1)nodes[nodes.length-1].next=1;
  if(mode==="merge"&&nodes.length===6){nodes[2].next=null;pointers.a=0;pointers.b=3;head=null;}
  record("Initial state");
  if(mode==="append"||mode==="insert-after"){
    const id=create("Not Like Us");
    if(head===null)link(null,id);
    else {
      let cur=head;
      if(mode==="append")while(next(cur)!==null){pointers.cur=cur;record("Walk toward tail");cur=next(cur)!;}
      else cur=next(cur)??cur;
      pointers.cur=cur;record("Hold insertion predecessor");
      if(broken&&mode==="insert-after"){link(cur,id);link(id,next(cur));record("Wrong order creates a self-loop");}
      else {if(mode==="insert-after")link(id,next(cur));link(cur,id);}
    }
  }else if(mode==="delete"||mode==="remove-all"||mode==="dedupe"){
    let prev:Link=null,cur:Link=head;
    if(mode==="remove-all"){const dummy=create("Dummy");link(dummy,head);prev=dummy;pointers.dummy=dummy;}
    while(cur!==null){
      pointers.prev=prev;pointers.cur=cur;record("Inspect "+nodes[cur].value);
      const successor=next(cur);
      if(mode==="dedupe"){
        if(successor!==null&&nodes[cur].value===nodes[successor].value)link(cur,next(successor));
        else cur=successor;
      }else if(nodes[cur].value===target){
        if(broken){cur=successor;pointers.cur=cur;record("Rebind cur without editing any link");if(cur===null){record("Next read would fail on None");break;}cur=next(cur);continue;}
        link(prev,successor);
        if(mode==="delete")break;
        cur=successor;
      }else{prev=cur;cur=successor;}
    }
    if(mode==="remove-all"&&pointers.dummy!==undefined)link(null,next(pointers.dummy));
  }else if(mode==="cycle"){
    let slow:Link=head,fast:Link=head;
    while(fast!==null&&next(fast)!==null){
      slow=next(slow);fast=next(next(fast));pointers.slow=slow;pointers.fast=fast;record("Advance slow once and fast twice");
      if(slow===fast){record("Same node: cycle detected");return frames;}
    }
    record("Fast reaches end: no cycle");
  }else if(mode==="merge"){
    phase="Merge sorted chains";
    const dummy=create("Dummy");
    let a:Link=pointers.a,b:Link=pointers.b,tail:Link=dummy;
    while(a!==null&&b!==null){
      pointers.a=a;pointers.b=b;pointers.tail=tail;
      const chooseA=nodes[a].value<=nodes[b].value;
      record("Compare "+nodes[a].value+" and "+nodes[b].value);
      const chosen: number=chooseA?a:b;
      const successor=next(chosen);
      link(tail,chosen);
      if(chooseA)a=successor;else b=successor;
      tail=chosen;
      pointers.a=a;pointers.b=b;pointers.tail=tail;
      record("Advance selected chain and tail");
    }
    link(tail,a??b);
    link(null,next(dummy));
  }else if(mode==="palindrome"){
    phase="Find middle";
    let slow:Link=head,fast:Link=head;
    while(fast!==null&&next(fast)!==null){
      slow=next(slow);fast=next(next(fast));pointers.slow=slow;pointers.fast=fast;record("Advance slow and fast");
    }
    phase="Reverse second half";
    const reverse=(start:Link):Link=>{
      let prev:Link=null,cur:Link=start;
      while(cur!==null){
        const saved=next(cur);pointers.cur=cur;pointers.prev=prev;pointers.saved=saved;record("Save successor");
        link(cur,prev);prev=cur;cur=saved;
      }
      return prev;
    };
    const reversed=reverse(slow);
    phase="Compare halves";
    let left:Link=head,right:Link=reversed,matched=true;
    while(right!==null){
      pointers.left=left;pointers.right=right;
      matched=left!==null&&nodes[left].value===nodes[right].value;
      record(matched?"Values match":"Values differ");
      if(!matched)break;
      left=next(left);right=next(right);
    }
    phase="Restore original list";
    reverse(reversed);
    phase="Result";
    record("Palindrome: "+String(matched));
    return frames;
  }else if(mode==="sublist"){
    if(m<1||n>values.length||m>n){record("Invalid bounds");return frames;}
    if(m===n){record("One element: no changes");return frames;}
    phase="Find segment";
    const dummy=create("Dummy");link(dummy,head);
    let before:Link=dummy;
    for(let i=1;i<m;i++){before=next(before);pointers.before=before;record("Advance to segment predecessor");}
    const segmentTail=next(before);
    let cur:Link=segmentTail,prev:Link=null;
    phase="Reverse segment";
    for(let i=m;i<=n;i++){
      const saved=next(cur);pointers.cur=cur;pointers.prev=prev;pointers.saved=saved;record("Save successor");
      link(cur,prev);prev=cur;cur=saved;
    }
    phase="Reconnect boundaries";
    pointers.before=before;pointers.segmentTail=segmentTail;pointers.cur=cur;
    link(before,prev);link(segmentTail,cur);link(null,next(dummy));
  }else if(mode==="nth"){
    if(n<1||n>values.length){record("Invalid offset");return frames;}
    const dummy=create("Dummy");link(dummy,head);
    let slow:Link=dummy,fast:Link=dummy;
    for(let i=0;i<n;i++){fast=next(fast);pointers.fast=fast;pointers.slow=slow;record("Advance fast: "+(i+1)+" of "+n);}
    while(next(fast)!==null){fast=next(fast);slow=next(slow);pointers.fast=fast;pointers.slow=slow;record("Advance both pointers");}
    link(slow,next(next(slow)));link(null,next(dummy));
  }else{
    let prev:Link=null,cur:Link=head;
    while(cur!==null){const saved=next(cur);pointers.cur=cur;pointers.prev=prev;
      if(!broken){pointers.saved=saved;record("Save successor");}
      link(cur,prev);prev=cur;cur=broken?next(cur):saved;
    }
    link(null,prev);
    if(broken)record("Lost the remainder by overwriting next before saving it");
  }
  record("Finished");
  return frames;
}

export function LinkedListOperations({mode}:{mode:Mode}){
  const [index,setIndex]=useState(0);
  const [broken,setBroken]=useState(false);
  const [n,setN]=useState(mode==="sublist"?4:3);
  const [m,setM]=useState(2);
  const selectable=mode==="delete"||mode==="append";
  const values=mode==="merge"?["09:01","09:04","09:09","09:02","09:06","09:07"]:mode==="palindrome"?(index===0?["SFO","DEN","JFK","DEN","SFO"]:["SFO","DEN","JFK"]):mode==="sublist"?["Depot","Elm","Oak","Pine","Main"]:mode==="remove-all"?(index===1?["Neon","Neon","Neon"]:["Neon","Drift","Neon","Ember","Neon"]):mode==="dedupe"?["21","21","22","23","23"]:mode==="cycle"?["Ana","Ben","Cyd","Dev"]:mode==="nth"?["shop","blog","news","docs","mail"]:selectable?cases[index].values:songs;
  const target=mode==="remove-all"?"Neon":cases[index].target;
  return <section aria-label="Linked list pointer simulation">
    {selectable&&<label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{cases.map((c,i)=><option key={c.label} value={i}>{c.label}</option>)}</select></label>}
    {mode==="remove-all"&&<label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}><option value={0}>Mixed values</option><option value={1}>All matching</option></select></label>}
    {["insert-after","delete","cycle","reverse-bug"].includes(mode)&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/>{mode==="cycle"?"Create cycle":"Broken variant"}</label>}
    {mode==="palindrome"&&<label>Booking <select value={index} onChange={e=>setIndex(Number(e.target.value))}><option value={0}>Round trip</option><option value={1}>One way</option></select></label>}
    {mode==="sublist"&&<><label>From <input type="number" min={1} max={n} value={m} onChange={e=>setM(Math.max(1,Math.min(n,Math.trunc(Number(e.target.value)||1))))}/></label><label>Through <input type="number" min={m} max={5} value={n} onChange={e=>setN(Math.max(m,Math.min(5,Math.trunc(Number(e.target.value)||m))))}/></label></>}
    {mode==="nth"&&<label>Offset <input type="number" min={1} max={5} value={n} onChange={e=>setN(Math.max(1,Math.min(5,Math.trunc(Number(e.target.value)||1))))}/></label>}
    <TracePlayer key={mode+index+String(broken)+n+":"+m} frames={pointerFrames(mode,values,target,broken,n,m)} render={frame=><>
      <p role="status">{frame.phase}: {frame.note}</p><p>Head: {frame.head??"None"} · Reference writes: {frame.writes}</p>
      <p>{Object.entries(frame.pointers).map(([name,id])=>name+" = "+(id??"None")).join(" · ")}</p>
      <table aria-label="Node objects and references"><thead><tr><th>Identity</th><th>Value</th><th>Next</th></tr></thead><tbody>{frame.nodes.map((node,i)=><tr key={i}><td>{i}</td><td>{node.value}</td><td>{node.next??"None"}</td></tr>)}</tbody></table>
      <p>Reachable chain: {(()=>{const seen=new Set<number>(),chain:string[]=[];let cur=frame.head;while(cur!==null&&!seen.has(cur)){seen.add(cur);chain.push(frame.nodes[cur].value+" (#"+cur+")");cur=frame.nodes[cur].next;}return [...chain,cur===null?"None":"Cycle to #"+cur].join(" → ");})()}</p>
    </>}/>
  </section>;
}
