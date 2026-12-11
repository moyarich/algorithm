import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { fromLevelOrder, treeRows, type TreeNode } from "./TreeModel.js";
import { TreeDiagram } from "./TreeDiagram.js";

type PairFrame={note:string;left:number|null;right:number|null;stack:string[];result?:boolean};
export function pairFrames(a:TreeNode|null,b:TreeNode|null,mirror=false):PairFrame[]{
  const frames:PairFrame[]=[],stack:string[]=[];
  const record=(note:string,p:TreeNode|null,q:TreeNode|null,result?:boolean)=>frames.push({note,left:p?.id??null,right:q?.id??null,stack:[...stack],result});
  function visit(p:TreeNode|null,q:TreeNode|null):boolean{
    stack.push("("+(p?.value??"None")+", "+(q?.value??"None")+")");
    record("Compare corresponding positions",p,q);
    let result:boolean;
    if(!p&&!q){result=true;record("Both absent: match",p,q);}
    else if(!p||!q){result=false;record("Exactly one absent: structural mismatch",p,q);}
    else if(p.value!==q.value){result=false;record("Values differ",p,q);}
    else{
      record(mirror?"Values match; compare opposite children":"Values match; compare same-side children",p,q);
      result=visit(p.left,mirror?q.right:q.left);
      if(result)result=visit(p.right,mirror?q.left:q.right);
      else record("Short-circuit: skip second pair",p,q);
    }
    record("Return "+result,p,q,result);stack.pop();return result;
  }
  const result=visit(a,b);record("Finished",null,null,result);return frames;
}

type PathFrame={note:string;active:number|null;stack:{id:number|null;value:number|null;remaining:number}[];path:number[];ids:number[];matches:number[][];appends:number;pops:number;result?:boolean};
export function pathFrames(root:TreeNode|null,target:number,all:boolean,broken:"none"|"no-pop"|"no-copy"="none"):PathFrame[]{
  const frames:PathFrame[]=[],stack:PathFrame["stack"]=[],path:number[]=[],ids:number[]=[],matches:number[][]=[];
  let appends=0,pops=0;
  const record=(note:string,active:number|null=null,result?:boolean)=>frames.push({note,active,stack:stack.map(f=>({...f})),path:[...path],ids:[...ids],matches:matches.map(m=>[...m]),appends,pops,result});
  function visit(node:TreeNode|null,remaining:number):boolean{
    stack.push({id:node?.id??null,value:node?.value??null,remaining});record("Enter with target "+remaining,node?.id??null);
    if(!node){record("Absent child is not a leaf");stack.pop();return false;}
    remaining-=node.value;stack[stack.length-1].remaining=remaining;
    path.push(node.value);ids.push(node.id);appends++;
    record("Subtract "+node.value+"; remaining "+remaining,node.id);
    let found=false;
    if(!node.left&&!node.right){
      found=remaining===0;record(found?"Leaf matches target":"Leaf does not match",node.id);
      if(found){matches.push(broken==="no-copy"&&all?path:[...path]);record(broken==="no-copy"&&all?"Store shared path reference (bug)":"Save matching path",node.id);}
    }else{
      const left=visit(node.left,remaining);
      const right=all||!left?visit(node.right,remaining):false;
      found=left||right;
      if(left&&!all)record("Short-circuit: skip right subtree",node.id);
    }
    if(!all||broken!=="no-pop"){path.pop();ids.pop();pops++;record(all?"Undo append":"Return from current frame",node.id);}
    else record("Bug: omit pop",node.id);
    stack.pop();return found;
  }
  record("Ready");const result=visit(root,target);record("Finished",null,result);return frames;
}
const sameExamples=[
  {label:"Identical trees",a:[1,2,3,4],b:[1,2,3,4]},
  {label:"Same values, different shape",a:[1,2,3,4],b:[1,2,3,null,4]},
  {label:"Different values",a:[1,2,3],b:[1,2,4]},
  {label:"Both empty",a:[],b:[]},
];
const mirrorExamples=[
  {label:"Symmetric",values:[1,2,2,3,4,4,3]},
  {label:"Not symmetric",values:[1,2,2,null,3,null,3]},
  {label:"Single node",values:[1]},
  {label:"Empty tree",values:[]},
];
export function TreePathSimulator({mode}:{mode:"same"|"symmetric"|"path"|"paths"}){
  const [index,setIndex]=useState(0);
  const [target,setTarget]=useState(mode==="paths"?22:20);
  const [broken,setBroken]=useState<"none"|"no-pop"|"no-copy">("none");
  if(mode==="same"||mode==="symmetric"){
    const mirror=mode==="symmetric",examples=mirror?mirrorExamples:sameExamples;
    const root=mirror?fromLevelOrder(mirrorExamples[index].values):null;
    const a=mirror?root?.left??null:fromLevelOrder(sameExamples[index].a);
    const b=mirror?root?.right??null:fromLevelOrder(sameExamples[index].b);
    return <section aria-label="Parallel tree comparison">
      <label>Example <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{examples.map((example,i)=><option key={i} value={i}>{example.label}</option>)}</select></label>
      <TracePlayer key={mode+index} frames={pairFrames(a,b,mirror)} render={frame=><>
        <p role="status">{frame.note}</p>
        {mirror?<TreeDiagram nodes={treeRows(root)} active={frame.left} highlighted={frame.right===null?[]:[frame.right]}/>:<div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:12}}><div><h4>Tree A</h4><TreeDiagram nodes={treeRows(a)} active={frame.left}/></div><div><h4>Tree B</h4><TreeDiagram nodes={treeRows(b)} active={frame.right}/></div></div>}
        <p>Pair stack: {frame.stack.join(" → ")||"Empty"}</p>
        {frame.result!==undefined&&<p>Return: {String(frame.result)}</p>}
      </>}/>
    </section>;
  }
  const all=mode==="paths",root=fromLevelOrder(index===1?[]:all?[5,4,8,11,null,13,4,7,2,null,null,5,1]:[5,4,8,11,null,null,7]);
  return <section aria-label="Root-to-leaf path sum">
    <label>Tree <select value={index} onChange={e=>setIndex(Number(e.target.value))}><option value={0}>Lesson tree</option><option value={1}>Empty tree</option></select></label>{" "}
    <label>Target <input type="number" min={-100} max={100} value={target} onChange={e=>setTarget(Math.max(-100,Math.min(100,Math.trunc(Number(e.target.value)||0))))}/></label>
    {all&&<label>Implementation <select value={broken} onChange={e=>setBroken(e.target.value as typeof broken)}><option value="none">Correct</option><option value="no-pop">Omit pop</option><option value="no-copy">Store shared path</option></select></label>}
    <TracePlayer key={mode+index+":"+target+broken} frames={pathFrames(root,target,all,broken)} render={frame=><>
      <p role="status">{frame.note}</p><TreeDiagram nodes={treeRows(root)} active={frame.active} highlighted={frame.ids}/>
      <table><thead><tr><th>Frame value</th><th>Remaining target</th></tr></thead><tbody>{frame.stack.map((f,i)=><tr key={i}><td>{f.value??"None"}</td><td>{f.remaining}</td></tr>)}</tbody></table>
      <p>Current path: {frame.path.join(" → ")||"Empty"}</p>
      {all&&<p>Appends: {frame.appends} · Pops: {frame.pops}</p>}
      <p>Matching paths: {JSON.stringify(frame.matches)}</p>
      {frame.result!==undefined&&<p>{all?"Result paths: "+JSON.stringify(frame.matches):"Result: "+String(frame.result)}</p>}
    </>}/>
  </section>;
}
