import { useState } from "react";
import { fromLevelOrder, treeRows, type TreeNode } from "./TreeModel.js";
import { TreeDiagram } from "./TreeDiagram.js";

type Task={prompt:string;expected:number[];ordered:boolean;rule:string};
const bstValues=[8,3,10,1,6,null,14,null,null,4,7,13];
const bstTasks:Task[]=[
  {prompt:"Select the search path for 7.",expected:[8,3,6,7],ordered:true,rule:"Compare the target at each node and follow one child."},
  {prompt:"Which nodes are eliminated by the first comparison when searching for 7? Exclude the root.",expected:[10,14,13],ordered:false,rule:"All values in the right subtree exceed 8."},
  {prompt:"Select the path to the minimum.",expected:[8,3,1],ordered:true,rule:"Follow left references until absent."},
  {prompt:"Select the path to the maximum.",expected:[8,10,14],ordered:true,rule:"Follow right references until absent."},
  {prompt:"Produce inorder traversal.",expected:[1,3,4,6,7,8,10,13,14],ordered:true,rule:"Left subtree, node, right subtree."},
  {prompt:"Select the fourth smallest value.",expected:[6],ordered:false,rule:"Count four values in increasing order."},
  {prompt:"Select LCA(4, 7).",expected:[6],ordered:false,rule:"Find the first node where target directions split."},
  {prompt:"Select LCA(3, 6).",expected:[3],ordered:false,rule:"A target can itself be the common ancestor."},
  {prompt:"Select every node in the permitted range (3, 8).",expected:[4,6,7],ordered:false,rule:"Both bounds are exclusive."},
  {prompt:"Select every node with a finite inherited lower bound.",expected:[10,6,14,4,7,13],ordered:false,rule:"Any right turn on the root-to-node path creates a finite lower bound."},
];
const bfsValues=[[1,2,3,4,5,6,7],[1,2,3,4,5,null,6,7]];
const bfsModes=["Level order","Right side view","Left side view","Zigzag"] as const;
function levelNodes(root:TreeNode|null):TreeNode[][]{
  let current=root?[root]:[];const levels:TreeNode[][]=[];
  while(current.length){levels.push(current);current=current.flatMap(n=>[n.left,n.right].filter((v):v is TreeNode=>v!==null));}
  return levels;
}
export function TreeOrderAssessment({mode}:{mode:"bfs"|"bst"}){
  const [task,setTask]=useState(0),[example,setExample]=useState(0),[selected,setSelected]=useState<number[]>([]),[rejected,setRejected]=useState<number|undefined>(),[feedback,setFeedback]=useState(""),[revealed,setRevealed]=useState(false);
  const root=fromLevelOrder(mode==="bst"?bstValues:bfsValues[example]),nodes=treeRows(root),levels=levelNodes(root);
  const expectedBfs=levels.flatMap((level,i)=>task===1?level.slice(-1):task===2?level.slice(0,1):task===3&&i%2?[...level].reverse():level).map(n=>n.value);
  const item:Task=mode==="bst"?bstTasks[task]:{prompt:"Produce "+bfsModes[task].toLowerCase()+".",expected:expectedBfs,ordered:true,rule:task===1?"Choose the last node on each level.":task===2?"Choose the first node on each level.":task===3?"Alternate direction on successive levels.":"Finish each level before descending."};
  const expected=item.expected.map(v=>nodes.find(n=>n.value===v)!.id);
  const complete=selected.length===expected.length;
  function reset(){setSelected([]);setRejected(undefined);setFeedback("");setRevealed(false);}
  function choose(id:number){
    setRejected(undefined);setRevealed(false);
    if(selected.includes(id)){setSelected(item.ordered?selected.slice(0,selected.indexOf(id)):selected.filter(v=>v!==id));setFeedback("Selection removed.");return;}
    if(item.ordered?id===expected[selected.length]:expected.includes(id)){setSelected([...selected,id]);setFeedback("Correct selection.");}
    else{setRejected(id);setFeedback((item.ordered?"Incorrect position "+(selected.length+1)+". ":"Node does not belong in the answer. ")+item.rule);}
  }
  return <section aria-label="Interactive tree assessment">
    {mode==="bfs"&&<label>Tree <select value={example} onChange={e=>{setExample(Number(e.target.value));reset();}}><option value={0}>Perfect</option><option value={1}>Uneven</option></select></label>}
    <label> Task <select value={task} onChange={e=>{setTask(Number(e.target.value));reset();}}>{(mode==="bst"?bstTasks.map(t=>t.prompt):bfsModes).map((label,i)=><option key={i} value={i}>{label}</option>)}</select></label>
    <p>{item.prompt} ({item.ordered?"Ordered":"Set selection"})</p>
    <TreeDiagram nodes={nodes} active={null} highlighted={selected} numbered={item.ordered?selected:[]} rejected={rejected} onSelect={choose}/>
    <p>Selected: {selected.map(id=>nodes.find(n=>n.id===id)?.value).join(" → ")||"None"}</p>
    <p role="status">{complete?(revealed?"Answer revealed. ":"Correct. ")+item.rule:feedback||"Select nodes on the diagram."}</p>
    <button type="button" onClick={reset}>Reset</button>{" "}
    <button type="button" onClick={()=>{setSelected(selected.slice(0,-1));setRejected(undefined);setFeedback("");setRevealed(false);}} disabled={!selected.length}>Undo one</button>{" "}
    <button type="button" onClick={()=>{setSelected(expected);setRejected(undefined);setRevealed(true);}}>Show the right order</button>{" "}
    {complete&&<button type="button" onClick={()=>{setTask((task+1)%(mode==="bst"?bstTasks.length:bfsModes.length));reset();}}>Next task</button>}
  </section>;
}
