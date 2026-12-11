import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Mode = "organization" | "folders" | "comments" | "count-comments" | "people-line";
type TreeNode = { id: string; label: string; children?: TreeNode[]; container?: boolean };
type Local = { id: string; values: string[]; count: number };
type Frame = { note: string; stack: Local[]; visited: string[]; output: string[]; calls: number; peak: number; count?: number };

const organization: TreeNode = {id:"dana",label:"Dana Whitfield",children:[
  {id:"team-dana",label:"Dana's team",container:true,children:[
    {id:"priya",label:"Priya Raman",children:[{id:"team-priya",label:"Priya's team",container:true,children:[
      {id:"sam",label:"Sam Okafor"},{id:"lena",label:"Lena Fischer"}
    ]}]},{id:"marco",label:"Marco Silva"}
  ]}
]};
const folders: TreeNode = {id:"root",label:"project/",container:true,children:[
  {id:"readme",label:"README.md"},{id:"src",label:"src/",container:true,children:[
    {id:"main",label:"main.py"},{id:"utils",label:"utils/",container:true,children:[{id:"helper",label:"helper.py"}]}
  ]},{id:"tests",label:"tests/",container:true,children:[{id:"test",label:"test_main.py"}]}
]};
const comments: TreeNode = {id:"c1",label:"Original comment",children:[
  {id:"c2",label:"First reply",children:[{id:"c3",label:"Nested reply"},{id:"c4",label:"Another nested reply"}]},
  {id:"c5",label:"Second reply"}
]};
const people: TreeNode = {id:"alice",label:"Alice",children:[{id:"bob",label:"Bob",children:[{id:"carol",label:"Carol"}]}]};
const roots: Record<Mode,TreeNode> = {organization,folders,comments,"count-comments":comments,"people-line":people};

export function recursiveTreeFrames(root: TreeNode, mode: Mode): Frame[] {
  const stack: Local[] = [], visited: string[] = [], output: string[] = [], frames: Frame[] = [];
  let calls=0,peak=0;
  const counting=mode==="count-comments"||mode==="people-line";
  const printing=mode==="comments";
  const record=(note:string,count?:number)=>frames.push({note,stack:stack.map(s=>({...s,values:[...s.values]})),visited:[...visited],output:[...output],calls,peak,count});
  function visit(node: TreeNode, prefix=""): Local {
    const fullLabel=prefix+node.label;
    const local:Local={id:node.id,values:[],count:node.container?0:1};
    stack.push(local);
    calls++;
    peak=Math.max(peak,stack.length);
    visited.push(node.id);
    record("Enter "+fullLabel);
    if(!node.container&&!counting){
      local.values.push(mode==="folders"?fullLabel:node.label);
      if(printing)output.push("  ".repeat(stack.length-1)+node.label);
      record(printing?"Print "+node.label:"Collect "+fullLabel);
    }
    for(const child of node.children??[]){
      const result=visit(child,mode==="folders"?fullLabel:prefix);
      local.count+=result.count;
      if(!counting&&!printing)local.values.push(...result.values);
      record("Resume "+node.label+" after "+child.label);
    }
    stack.pop();
    if(!stack.length&&!counting&&!printing)output.push(...local.values);
    record("Return from "+node.label+(counting?": "+local.count:""),counting?local.count:undefined);
    return local;
  }
  record("Ready");
  visit(root);
  return frames;
}

function TreeView({node,frame}:{node:TreeNode;frame:Frame}){
  const active=frame.stack.at(-1)?.id===node.id;
  return <li><span style={{fontWeight:active?700:400,outline:active?"2px solid currentColor":undefined,padding:2}}>{node.label}{active?" (active)":frame.visited.includes(node.id)?" (visited)":""}</span>
    {!!node.children?.length&&<ul>{node.children.map(child=><TreeView key={child.id} node={child} frame={frame}/>)}</ul>}
  </li>;
}
function labels(node:TreeNode): [string,string][] {
  return [[node.id,node.label],...(node.children??[]).flatMap(labels)];
}
export function RecursiveTreeSimulator({mode}:{mode:Mode}){
  const root=roots[mode];
  const names=new Map(labels(root));
  const counting=mode==="count-comments"||mode==="people-line";
  return <TracePlayer key={mode} frames={recursiveTreeFrames(root,mode)} render={frame=><>
    <p role="status">{frame.note}</p>
    <p>Calls: {frame.calls} · Live frames: {frame.stack.length} · Peak frames: {frame.peak}</p>
    <ul aria-label="Nested data structure"><TreeView node={root} frame={frame}/></ul>
    <h4>Call stack (oldest first)</h4>
    <ol>{frame.stack.map(local=><li key={local.id}>{names.get(local.id)}{counting?" · total: "+local.count:mode==="comments"?"":" · collected: ["+local.values.join(", ")+"]"}</li>)}</ol>
    {!counting&&<><h4>{mode==="comments"?"Printed output":"Returned list"}</h4><pre style={{whiteSpace:"pre-wrap"}}>{frame.output.join("\n")||"Empty"}</pre></>}
    {frame.count!==undefined&&<p>{frame.stack.length?"Child return value":"Final count"}: {frame.count}</p>}
  </>}/>;
}
