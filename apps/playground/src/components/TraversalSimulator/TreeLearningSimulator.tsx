import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { fromLevelOrder, treeRows, type TreeNode } from "./TreeModel.js";
import { TreeDiagram } from "./TreeDiagram.js";

const examples=[
  {label:"Tree A",values:[1,2,3,4,5,null,6]},
  {label:"Tree B (right-skewed)",values:[1,null,2,null,3,null,4]},
  {label:"Tree C (perfect)",values:[1,2,3,4,5,6,7]},
];
type Order="preorder"|"inorder"|"postorder";
export function traversalIds(root:TreeNode|null,order:Order):number[]{
  const result:number[]=[];
  function walk(node:TreeNode|null){
    if(!node)return;
    if(order==="preorder")result.push(node.id);
    walk(node.left);
    if(order==="inorder")result.push(node.id);
    walk(node.right);
    if(order==="postorder")result.push(node.id);
  }
  walk(root);return result;
}

export function treeFacts(root:TreeNode|null){
  const facts:{id:number;value:number;depth:number;height:number;ancestors:number[];subtree:number[];leaf:boolean}[]=[];
  function visit(node:TreeNode|null,ancestors:number[]):{height:number;ids:number[]}{
    if(!node)return {height:-1,ids:[]};
    const left=visit(node.left,[...ancestors,node.id]),right=visit(node.right,[...ancestors,node.id]);
    const height=1+Math.max(left.height,right.height),ids=[node.id,...left.ids,...right.ids];
    facts.push({id:node.id,value:node.value,depth:ancestors.length,height,ancestors:[...ancestors],subtree:ids,leaf:!node.left&&!node.right});
    return {height,ids};
  }
  visit(root,[]);return facts.sort((a,b)=>a.id-b.id);
}
const tasks=[
  {tree:0,prompt:"Select every leaf in Tree A.",kind:"leaf",value:0},
  {tree:0,prompt:"Select every ancestor of node 5 (excluding 5).",kind:"ancestors",value:5},
  {tree:0,prompt:"Select the subtree rooted at node 2, including 2.",kind:"subtree",value:2},
  {tree:0,prompt:"Select every node at depth 2.",kind:"depth",value:2},
  {tree:1,prompt:"Select every node of height 1.",kind:"height",value:1},
  {tree:1,prompt:"Select every ancestor of node 4.",kind:"ancestors",value:4},
  {tree:2,prompt:"Select every node at depth 1.",kind:"depth",value:1},
  {tree:2,prompt:"Select every node of height 0.",kind:"height",value:0},
] as const;

function TerminologyExercise(){
  const [task,setTask]=useState(0),[selected,setSelected]=useState<number[]>([]),[rejected,setRejected]=useState<number|undefined>(),[feedback,setFeedback]=useState("");
  const item=tasks[task],root=fromLevelOrder(examples[item.tree].values),facts=treeFacts(root),nodes=treeRows(root);
  const target=facts.find(f=>f.value===item.value);
  const expected=item.kind==="ancestors"?target!.ancestors:item.kind==="subtree"?target!.subtree:facts.filter(f=>item.kind==="leaf"?f.leaf:item.kind==="depth"?f.depth===item.value:f.height===item.value).map(f=>f.id);
  const complete=selected.length===expected.length;
  function choose(id:number){
    setRejected(undefined);
    if(selected.includes(id)){setSelected(selected.filter(v=>v!==id));setFeedback("Selection removed.");return;}
    if(expected.includes(id)){setSelected([...selected,id]);setFeedback("Correct selection.");return;}
    setRejected(id);
    const fact=facts.find(f=>f.id===id)!;
    setFeedback(item.kind==="leaf"?fact.value+" has at least one child.":item.kind==="depth"?"Depth of "+fact.value+" is "+fact.depth+".":item.kind==="height"?"Height of "+fact.value+" is "+fact.height+".":fact.value+" is not in the requested relationship.");
  }
  function reset(){setSelected([]);setRejected(undefined);setFeedback("");}
  return <section aria-label="Tree terminology exercise"><p>Task {task+1} of {tasks.length}: {item.prompt}</p>
    <TreeDiagram nodes={nodes} active={null} highlighted={selected} rejected={rejected} onSelect={choose}/>
    <p role="status">{complete?"Correct: all required nodes selected.":feedback||"Select nodes on the tree."}</p>
    <button type="button" onClick={reset}>Reset</button>{" "}
    {complete&&<button type="button" onClick={()=>{setTask((task+1)%tasks.length);reset();}}>{task===tasks.length-1?"Start again":"Next task"}</button>}
  </section>;
}

function TraversalExercise(){
  const [tree,setTree]=useState(0),[order,setOrder]=useState<Order>("preorder"),[selected,setSelected]=useState<number[]>([]),[rejected,setRejected]=useState<number|undefined>(),[errors,setErrors]=useState(0),[attempts,setAttempts]=useState(0),[feedback,setFeedback]=useState(""),[revealed,setRevealed]=useState(false);
  const root=fromLevelOrder(examples[tree].values),nodes=treeRows(root),expected=traversalIds(root,order);
  const value=(id:number)=>nodes.find(n=>n.id===id)?.value;
  const rule=order==="preorder"?"Visit node before children.":order==="inorder"?"Visit left subtree, then node, then right subtree.":"Visit both children before the node.";
  function reset(){setSelected([]);setRejected(undefined);setErrors(0);setAttempts(0);setFeedback("");setRevealed(false);}
  function choose(id:number){
    setRejected(undefined);setRevealed(false);
    if(selected.includes(id)){setSelected(selected.slice(0,selected.indexOf(id)));setAttempts(0);setFeedback("Removed this node and later selections.");return;}
    if(id===expected[selected.length]){setSelected([...selected,id]);setAttempts(0);setFeedback("Correct next node.");return;}
    setRejected(id);setErrors(errors+1);setAttempts(attempts+1);setFeedback(rule+(attempts>=1?" Next node is "+value(expected[selected.length])+".":" Try again."));
  }
  return <section aria-label="Traversal order exercise">
    <label>Tree <select value={tree} onChange={e=>{setTree(Number(e.target.value));reset();}}>{examples.map((item,i)=><option key={i} value={i}>{item.label}</option>)}</select></label>{" "}
    <label>Order <select value={order} onChange={e=>{setOrder(e.target.value as Order);reset();}}>{["preorder","inorder","postorder"].map(item=><option key={item}>{item}</option>)}</select></label>
    <TreeDiagram nodes={nodes} active={null} highlighted={selected} numbered={selected} rejected={rejected} onSelect={choose}/>
    <p>Sequence: {selected.map(value).join(" → ")||"Empty"}</p>
    <p role="status">{selected.length===expected.length?(revealed?"Revealed sequence. ":"Correct traversal. ")+rule+" Rejected selections: "+errors:feedback||rule}</p>
    <button type="button" onClick={()=>{setSelected(selected.slice(0,-1));setRejected(undefined);setAttempts(0);setRevealed(false);setFeedback("");}} disabled={!selected.length}>Undo one</button>{" "}
    <button type="button" onClick={()=>{setSelected(expected);setRevealed(true);setRejected(undefined);}}>Show the right order</button>{" "}
    <button type="button" onClick={reset}>Reset</button>
  </section>;
}

type BuildFrame={note:string;nodes:ReturnType<typeof treeRows>;active:number|null;result:string};
export function constructionFrames():BuildFrame[]{
  const frames:BuildFrame[]=[];
  let root:TreeNode|null=null,result="";
  const record=(note:string,active:number|null=null)=>frames.push({note,nodes:treeRows(root),active,result});
  const node=(id:number,value:number):TreeNode=>({id,value,left:null,right:null});
  record("No root reference yet");
  root=node(0,1);record("root = TreeNode(1)",0);
  root.left=node(1,2);record("root.left = TreeNode(2)",1);
  root.right=node(2,3);record("root.right = TreeNode(3)",2);
  root.left.left=node(3,4);record("root.left.left = TreeNode(4)",3);
  root.left.right=node(4,5);record("root.left.right = TreeNode(5)",4);
  root.right.right=node(5,6);record("root.right.right = TreeNode(6)",5);
  for(const chain of [[],["left"],["left","right"],["right","right"],["left","left","left"]] as const){
    let current:TreeNode|null=root;result="";record("Resolve root",current.id);
    for(const side of chain){
      if(!current)break;
      current=current[side];record("Follow ."+side,current?.id??null);
    }
    result=current?String(current.value):"Error: cannot read .val of None";record("Read .val",current?.id??null);
  }
  return frames;
}
export function TreeLearningSimulator({mode}:{mode:"terms"|"traversal"|"construct"|"shape"|"inspect"}){
  const [index,setIndex]=useState(0);
  if(mode==="terms")return <TerminologyExercise/>;
  if(mode==="traversal")return <TraversalExercise/>;
  if(mode==="construct")return <TracePlayer frames={constructionFrames()} render={frame=><><p role="status">{frame.note}</p><TreeDiagram nodes={frame.nodes} active={frame.active}/><table><thead><tr><th>Identity</th><th>Value</th><th>Left</th><th>Right</th></tr></thead><tbody>{frame.nodes.map(n=><tr key={n.id}><td>{n.id}</td><td>{n.value}</td><td>{n.left??"None"}</td><td>{n.right??"None"}</td></tr>)}</tbody></table>{frame.result&&<p>Read result: {frame.result}</p>}</>}/>;
  const shapes=[{label:"Full, not complete",values:[1,2,3,null,null,4,5]},{label:"Complete, not perfect",values:[1,2,3,4,5]},{label:"Perfect",values:[1,2,3,4,5,6,7]},{label:"Skewed",values:[1,null,2,null,3,null,4]},{label:"Balanced, not complete",values:[1,2,3,null,4]}];
  const choices=mode==="shape"?shapes:examples,root=fromLevelOrder(choices[index].values),facts=treeFacts(root);
  return <section aria-label="Tree inspection"><label>Tree <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{choices.map((item,i)=><option key={i} value={i}>{item.label}</option>)}</select></label>
    <TreeDiagram nodes={treeRows(root)} active={null}/>
    <p>Nodes: {facts.length} · Edges: {Math.max(0,facts.length-1)} · Height: {facts[0]?.height??-1}</p>
    <table><thead><tr><th>Value</th><th>Depth</th><th>Height</th><th>Leaf?</th></tr></thead><tbody>{facts.map(f=><tr key={f.id}><td>{f.value}</td><td>{f.depth}</td><td>{f.height}</td><td>{f.leaf?"Yes":"No"}</td></tr>)}</tbody></table>
  </section>;
}
