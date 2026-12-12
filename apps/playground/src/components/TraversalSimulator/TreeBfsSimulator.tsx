import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { fromLevelOrder, treeRows } from "./TreeModel.js";
import { TreeFlowDiagram } from "./TreeFlowDiagram.js";

import { treeBfsFrames, type Mode } from "./TreeBfsFrames.js";

const examples=[
  {label:"Level order example",values:[3,9,20,null,null,15,7]},
  {label:"Deep left branch",values:[1,2,3,4,5,null,6,7]},
  {label:"Early exit example",values:[1,2,3,4,null,null,null,5]},
  {label:"Perfect tree",values:[1,2,3,4,5,6,7]},
  {label:"Skewed tree",values:[1,null,2,null,3,null,4]},
  {label:"Single node",values:[1]},
  {label:"Empty tree",values:[]},
];
export function TreeBfsSimulator({mode:initialMode="levels",initialExample=0,variants=false}:{mode?:Mode;initialExample?:number;variants?:boolean}){
  const [example,setExample]=useState(initialExample),[mode,setMode]=useState<Mode>(initialMode),[broken,setBroken]=useState(false);
  const root=fromLevelOrder(examples[example].values),nodes=treeRows(root);
  const modes:Mode[]=["levels","dfs-levels","right","left","largest","average","bottom","width","minimum","zigzag"];
  const effective=mode==="compare"?"levels":mode;
  return <section aria-label="Tree level traversal simulation">
    <label>Tree <select value={example} onChange={e=>setExample(Number(e.target.value))}>{examples.map((item,i)=><option key={item.label} value={i}>{item.label}</option>)}</select></label>{" "}
    {(variants||initialMode==="compare")&&<label>Operation <select value={effective} onChange={e=>setMode(e.target.value as Mode)}>{modes.map(item=><option key={item}>{item}</option>)}</select></label>}
    {effective==="levels"&&<label><input type="checkbox" checked={broken} onChange={e=>setBroken(e.target.checked)}/> Broken: reread queue length during level</label>}
    <TracePlayer key={effective+example+String(broken)} frames={treeBfsFrames(root,effective,effective==="levels"&&broken)} render={frame=><>
      <p role="status">{frame.note}</p>
      <TreeFlowDiagram nodes={nodes} active={frame.active} highlighted={frame.committed.length?frame.committed:frame.visited} numbered={frame.visited}/>
      <p>{effective==="dfs-levels"?"Call stack":"Queue (front first)"}:</p>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{frame.pending.map((item,i)=><code key={item.id} style={{padding:8,border:"1px "+(effective!=="dfs-levels"&&i>=frame.remaining?"dashed":"solid")+" currentColor"}}>{item.value} · d={item.depth}</code>)}</div>
      <p>Pending: {frame.pending.length} · Peak: {frame.peak} · Discovered: {frame.discovered.length} · Processed: {frame.visited.length}</p>
      {effective!=="dfs-levels"&&<><p>Original level items remaining: {frame.remaining}</p><p>Collected: {JSON.stringify(frame.collected)}</p></>}
      <p>Committed levels: {JSON.stringify(frame.levels)}</p>
      <p>Result: {JSON.stringify(frame.answer)}</p>
      {effective==="minimum"&&<p>Discovered but not processed: {frame.discovered.filter(id=>!frame.visited.includes(id)).map(id=>nodes.find(n=>n.id===id)?.value).join(", ")||"None"}</p>}
    </>}/>
  </section>;
}
