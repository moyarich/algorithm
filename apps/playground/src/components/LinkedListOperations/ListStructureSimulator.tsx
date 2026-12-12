import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

import { reorderFrames, referenceFrames, navigationFrames, type Mode } from "./ListStructureFrames.js";
import { ListChain, ListNodeTable, ListFlow } from "./ListViews.js";

const train=["Food","Mail","Wood","Tools","Steel","Grain"];

export function ListStructureSimulator({mode}:{mode:Mode}){
  const [size,setSize]=useState(4);
  const [from,setFrom]=useState(3);
  const [to,setTo]=useState(0);
  const [rebind,setRebind]=useState(false);
  const [operation,setOperation]=useState("back");
  const moving=mode==="array-move"||mode==="list-move";
  const frames=moving?reorderFrames(train.slice(0,size),from,to,mode==="list-move"):mode==="construct"||mode==="alias"?referenceFrames(mode,rebind):navigationFrames(mode,operation);
  return <section aria-label="List structure demonstration">
    {moving&&<>
      <label>Train size <select value={size} onChange={e=>{const n=Number(e.target.value);setSize(n);setFrom(n-1);setTo(0);}}>{[4,5,6].map(n=><option key={n}>{n}</option>)}</select></label>{" "}
      <label>Move carriage <select value={from} onChange={e=>setFrom(Number(e.target.value))}>{train.slice(0,size).map((carriage,i)=><option key={carriage} value={i}>{carriage}</option>)}</select></label>{" "}
      <label>To position <select value={to} onChange={e=>setTo(Number(e.target.value))}>{Array.from({length:size},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
    </>}
    {mode==="alias"&&<label>Operation <select value={rebind?"rebind":"mutate"} onChange={e=>setRebind(e.target.value==="rebind")}><option value="mutate">Mutate object</option><option value="rebind">Rebind variable</option></select></label>}
    {mode==="doubly"&&<label>Action <select value={operation} onChange={e=>setOperation(e.target.value)}><option value="back">Back</option><option value="forward">Forward</option><option value="delete">Remove current page</option></select></label>}
    <TracePlayer key={mode+":"+size+":"+from+":"+to+":"+rebind+":"+operation} frames={frames} render={frame=><>
      <p role="status">{frame.note}</p>
      <p>{mode==="array-move"?"Slot writes":"Object/reference writes"}: {frame.writes}</p>
      {frame.slots?<ol aria-label="Array slots">{frame.slots.map((carriage,i)=><li key={i}>{carriage??"Open slot"}</li>)}</ol>:<>
        <p>{Object.entries(frame.refs).map(([name,id])=>name+" = "+(id===null?"None":"#"+id)).join(" · ")}</p>
        <ListFlow nodes={frame.nodes} refs={frame.refs} doubly={mode==="doubly"}/>
        <ListNodeTable nodes={frame.nodes} doubly={mode==="doubly"}/>
        {Object.hasOwn(frame.refs,"head")&&<ListChain nodes={frame.nodes} head={frame.refs.head}/>}
      </>}
    </>}/>
  </section>;
}
