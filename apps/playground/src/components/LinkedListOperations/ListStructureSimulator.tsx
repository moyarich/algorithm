import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Link = number | null;
type Node = { value: string; next: Link; prev?: Link };
type Frame = { note: string; nodes: Node[]; refs: Record<string,Link>; writes: number; slots?: (string|null)[] };
type Mode = "construct" | "alias" | "array-move" | "list-move" | "doubly" | "circular";
const playlist=["Sunrise","Neon","Drift","Not Like Us","Ember","Halo"];

export function reorderFrames(values:string[],from:number,to:number,linked:boolean):Frame[]{
  const nodes:Node[]=values.map((value,i)=>({value,next:i+1<values.length?i+1:null}));
  const refs:Record<string,Link>={head:values.length?0:null};
  const slots:(string|null)[]=[...values];
  const frames:Frame[]=[];
  let writes=0;
  const record=(note:string)=>frames.push({note,nodes:nodes.map(n=>({...n})),refs:{...refs},writes,...(!linked?{slots:[...slots]}:{})});
  record("Initial playlist");
  if(from===to||from<0||to<0||from>=values.length||to>=values.length){record("No move");return frames;}
  if(!linked){
    const held=slots[from];slots[from]=null;record("Hold "+held+"; show the open slot");
    const direction=to<from?-1:1;
    for(let i=from;i!==to;i+=direction){
      slots[i]=slots[i+direction];slots[i+direction]=null;writes++;
      record("Shift a song into slot "+i);
    }
    slots[to]=held;writes++;record("Place held song in slot "+to);
  }else{
    // The caller supplies node and predecessor references; locating them is separate.
    const remaining=values.map((_,i)=>i).filter(i=>i!==from);
    const before=from===0?null:from-1;
    const target=to===0?null:remaining[to-1];
    refs.node=from;refs.before=before;refs.target=target;
    record("Hold node and both predecessor references");
    const link=(id:Link,next:Link)=>{
      if(id===null)refs.head=next;else nodes[id].next=next;
      writes++;record((id===null?"head":"#"+id+".next")+" ← "+(next??"None"));
    };
    link(before,nodes[from].next);
    link(from,target===null?refs.head:nodes[target].next);
    link(target,from);
  }
  record("Move complete");
  return frames;
}

export function referenceFrames(mode:"construct"|"alias",rebind:boolean):Frame[]{
  const nodes:Node[]=[],refs:Record<string,Link>={},frames:Frame[]=[];
  let writes=0;
  const record=(note:string)=>frames.push({note,nodes:nodes.map(n=>({...n})),refs:{...refs},writes});
  const allocate=(name:string,value:string)=>{refs[name]=nodes.length;nodes.push({value,next:null});record("Allocate "+name+" = Node("+value+")");};
  record("No objects allocated");
  if(mode==="construct"){
    allocate("a","Sunrise");allocate("b","Neon");allocate("c","Drift");
    nodes[0].next=1;writes++;record("a.next = b");
    nodes[1].next=2;writes++;record("b.next = c");
    refs.head=0;writes++;record("head = a");
  }else{
    allocate("x","Sunrise");refs.y=refs.x;record("y = x: both names refer to the same object");
    if(rebind)allocate("y","Drift");
    else{nodes[0].value="Neon";writes++;record("y.data = Neon: mutate the shared object");}
    record("x.data is "+nodes[refs.x!].value);
  }
  return frames;
}

export function navigationFrames(mode:"doubly"|"circular",operation:string):Frame[]{
  const values=mode==="doubly"?["news","docs","mail"]:["Ana","Ben","Cyd","Dev"];
  const nodes:Node[]=values.map((value,i)=>({value,next:i+1<values.length?i+1:mode==="circular"?0:null,...(mode==="doubly"?{prev:i===0?null:i-1}:{})}));
  const refs:Record<string,Link>={head:0,tail:values.length-1,cur:mode==="doubly"?1:0};
  let writes=0;
  const frames:Frame[]=[];
  const record=(note:string)=>frames.push({note,nodes:nodes.map(n=>({...n})),refs:{...refs},writes});
  record("Initial references");
  if(mode==="circular"){
    const start=refs.cur;
    do{refs.cur=nodes[refs.cur!].next;record("Next turn: "+nodes[refs.cur!].value);}while(refs.cur!==start);
    record("Returned to the starting object; stop this round");
  }else if(operation==="delete"){
    const node=refs.cur!;
    const before=nodes[node].prev??null,after=nodes[node].next;
    refs.before=before;refs.after=after;record("Hold both neighbors");
    if(before===null)refs.head=after;else nodes[before].next=after;
    writes++;record("Reconnect previous neighbor or head");
    if(after===null)refs.tail=before;else nodes[after].prev=before;
    writes++;record("Reconnect next neighbor or tail");
    refs.cur=after??before;record("Removed node is no longer in the history");
  }else{
    refs.cur=operation==="back"?nodes[refs.cur!].prev??null:nodes[refs.cur!].next;
    record("Read one "+(operation==="back"?"prev":"next")+" reference");
  }
  return frames;
}

function Chain({frame}:{frame:Frame}){
  if(!Object.hasOwn(frame.refs,"head"))return null;
  const seen=new Set<number>(),parts:string[]=[];
  let cur=frame.refs.head;
  while(cur!==null&&!seen.has(cur)){
    seen.add(cur);parts.push(frame.nodes[cur].value+" (#"+cur+")");cur=frame.nodes[cur].next;
  }
  return <p>Chain: {[...parts,cur===null?"None":"↻ #"+cur].join(" → ")}</p>;
}

export function ListStructureSimulator({mode}:{mode:Mode}){
  const [size,setSize]=useState(4);
  const [from,setFrom]=useState(3);
  const [to,setTo]=useState(0);
  const [rebind,setRebind]=useState(false);
  const [operation,setOperation]=useState("back");
  const moving=mode==="array-move"||mode==="list-move";
  const frames=moving?reorderFrames(playlist.slice(0,size),from,to,mode==="list-move"):mode==="construct"||mode==="alias"?referenceFrames(mode,rebind):navigationFrames(mode,operation);
  return <section aria-label="List structure demonstration">
    {moving&&<>
      <label>Playlist size <select value={size} onChange={e=>{const n=Number(e.target.value);setSize(n);setFrom(n-1);setTo(0);}}>{[4,5,6].map(n=><option key={n}>{n}</option>)}</select></label>{" "}
      <label>Move song <select value={from} onChange={e=>setFrom(Number(e.target.value))}>{playlist.slice(0,size).map((song,i)=><option key={song} value={i}>{song}</option>)}</select></label>{" "}
      <label>To position <select value={to} onChange={e=>setTo(Number(e.target.value))}>{Array.from({length:size},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
    </>}
    {mode==="alias"&&<label>Operation <select value={rebind?"rebind":"mutate"} onChange={e=>setRebind(e.target.value==="rebind")}><option value="mutate">Mutate object</option><option value="rebind">Rebind variable</option></select></label>}
    {mode==="doubly"&&<label>Action <select value={operation} onChange={e=>setOperation(e.target.value)}><option value="back">Back</option><option value="forward">Forward</option><option value="delete">Remove current page</option></select></label>}
    <TracePlayer key={mode+":"+size+":"+from+":"+to+":"+rebind+":"+operation} frames={frames} render={frame=><>
      <p role="status">{frame.note}</p>
      <p>{mode==="array-move"?"Slot writes":"Object/reference writes"}: {frame.writes}</p>
      {frame.slots?<ol aria-label="Array slots">{frame.slots.map((song,i)=><li key={i}>{song??"Open slot"}</li>)}</ol>:<>
        <p>{Object.entries(frame.refs).map(([name,id])=>name+" = "+(id===null?"None":"#"+id)).join(" · ")}</p>
        <table aria-label="Node objects"><thead><tr><th>Identity</th><th>Value</th>{mode==="doubly"&&<th>Prev</th>}<th>Next</th></tr></thead><tbody>{frame.nodes.map((node,i)=><tr key={i}><td>#{i}</td><td>{node.value}</td>{mode==="doubly"&&<td>{node.prev??"None"}</td>}<td>{node.next??"None"}</td></tr>)}</tbody></table>
        <Chain frame={frame}/>
      </>}
    </>}/>
  </section>;
}
