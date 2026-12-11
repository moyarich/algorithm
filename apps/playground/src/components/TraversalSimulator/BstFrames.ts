import { fromLevelOrder, treeRows, type TreeNode } from "./TreeModel.js";

export type Mode="delete"|"search"|"insert"|"local"|"bounds"|"inorder"|"validate-inorder"|"kth"|"rank"|"lca";
type Frame={note:string;nodes:ReturnType<typeof treeRows>;active:number|null;seen:number[];stack:number[];output:number[];ranges:Record<number,string>;counts:Record<number,number>;result?:string;rank:number;height:number;rejected?:number};
const reference=[8,3,10,1,6,null,14,null,null,4,7,13];
const ordered=[8,3,10,1,6,14,4,7,13];
const sorted=[1,3,4,6,7,8,10,13,14];
const fmt=(n:number)=>Number.isFinite(n)?String(n):n<0?"−∞":"+∞";
export function bstFrames(mode:Mode,example=0,target=7,k=3,p=4,q=7):Frame[]{
  let root=fromLevelOrder(mode==="insert"&&example>0?[]:["local","bounds","validate-inorder"].includes(mode)&&example===1?[5,3,7,null,null,4,8]:["local","bounds","validate-inorder"].includes(mode)&&example===2?[5,3,7,null,null,5,8]:reference);
  const frames:Frame[]=[],seen:number[]=[],stack:TreeNode[]=[],output:number[]=[],ranges:Record<number,string>={},counts:Record<number,number>={};
  let result:string|undefined,rank=k,rejected:number|undefined;
  const height=(node:TreeNode|null):number=>node?1+Math.max(height(node.left),height(node.right)):0;
  const record=(note:string,node:TreeNode|null=null)=>frames.push({note,nodes:treeRows(root),active:node?.id??null,seen:[...seen],stack:stack.map(n=>n.value),output:[...output],ranges:{...ranges},counts:{...counts},result,rank,height:height(root),rejected});
  const mark=(node:TreeNode)=>{if(!seen.includes(node.id))seen.push(node.id);};
  record("Ready");
  if (mode === "lca") {
    const values = new Set(treeRows(root).map(node => node.value));
    if (!values.has(p) || !values.has(q)) { result = "Not found"; record(result); return frames; }
  }
  if(mode==="search"||mode==="lca"){
    let node=root;
    while(node){
      mark(node);record(mode==="search"?"Compare "+target+" with "+node.value:"Compare targets "+p+" and "+q+" with "+node.value,node);
      if(mode==="search"){
        if(target===node.value){result="Found "+target;record(result,node);return frames;}
        const left=target<node.value;record(left?"Go left; discard right subtree":"Go right; discard left subtree",node);node=left?node.left:node.right;
      }else{
        if(p<node.value&&q<node.value){record("Both smaller: go left",node);node=node.left;}
        else if(p>node.value&&q>node.value){record("Both larger: go right",node);node=node.right;}
        else{result="Lowest common ancestor: "+node.value;record(result,node);return frames;}
      }
    }
    result="Not found";record(result);return frames;
  }
  if(mode==="delete"){
    function remove(node:TreeNode|null,value:number):TreeNode|null{
      if(!node){record("Value not found");return null;}
      mark(node);record("Compare deletion target "+value+" with "+node.value,node);
      if(value<node.value)node.left=remove(node.left,value);
      else if(value>node.value)node.right=remove(node.right,value);
      else{
        if(!node.left||!node.right){record(!node.left&&!node.right?"Remove leaf":"Replace node by its only child",node);return node.left??node.right;}
        let successor=node.right;
        while(successor.left){mark(successor);record("Find inorder successor",successor);successor=successor.left;}
        mark(successor);record("Successor is "+successor.value,successor);
        const replacement=successor.value;
        node.right=remove(node.right,replacement);
        node.value=replacement;
      }
      return node;
    }
    root=remove(root,target);result="Deletion complete";record("Finished");return frames;
  }
  if(mode==="insert"){
    let nextId=treeRows(root).length;
    for(const value of example===1?ordered:example===2?sorted:[target]){
      const make=():TreeNode=>({id:nextId++,value,left:null,right:null});
      if(!root){root=make();record("Create root "+value,root);continue;}
      let node:TreeNode=root;
      while(true){
        mark(node);record("Compare "+value+" with "+node.value,node);
        if(node.value===value){record("Duplicate rejected by strict BST policy",node);break;}
        const side=value<node.value?"left":"right",child=node[side];
        if(!child){node[side]=make();record("Attach new leaf at "+node.value+"."+side,node[side]);break;}
        record("Follow "+side+" reference",node);node=child;
      }
    }
    result="Height in nodes: "+height(root);record("Finished");return frames;
  }
  if(mode==="local"||mode==="bounds"){
    function valid(node:TreeNode|null,low:number,high:number):boolean{
      if(!node)return true;
      stack.push(node);mark(node);
      if(mode==="bounds")ranges[node.id]="("+fmt(low)+", "+fmt(high)+")";
      record(mode==="bounds"?"Check "+fmt(low)+" < "+node.value+" < "+fmt(high):"Compare only immediate children",node);
      const ok=mode==="bounds"?low<node.value&&node.value<high:(!node.left||node.left.value<node.value)&&(!node.right||node.right.value>node.value);
      let pass=false;
      if(!ok){rejected=node.id;record("Ordering violation",node);}
      else{pass=valid(node.left,low,node.value)&&valid(node.right,node.value,high);}
      record("Return "+pass,node);stack.pop();return pass;
    }
    result=String(valid(root,-Infinity,Infinity));record("Finished");return frames;
  }
  if(mode==="rank"){
    function count(node:TreeNode|null):number{
      if(!node)return 0;
      const n=1+count(node.left)+count(node.right);counts[node.id]=n;return n;
    }
    count(root);record("Precompute subtree counts (maintained between queries)");
    let node=root;
    while(node){
      mark(node);const left=node.left?counts[node.left.id]:0;
      record("Rank "+rank+"; left subtree contains "+left+" nodes",node);
      if(rank===left+1){result=String(node.value);record("Found requested rank",node);return frames;}
      if(rank<=left){record("Descend left",node);node=node.left;}
      else{rank-=left+1;record("Subtract "+(left+1)+" and descend right",node);node=node.right;}
    }
    result="Rank out of range";record(result);return frames;
  }
  let node=root,previous=-Infinity;
  while(node||stack.length){
    while(node){stack.push(node);mark(node);record("Push "+node.value+"; descend left",node);node=node.left;}
    node=stack.pop()!;output.push(node.value);
    record("Pop "+node.value,node);
    if(mode==="validate-inorder"){
      if(node.value<=previous){rejected=node.id;result="false";record("Not increasing: "+previous+" ≥ "+node.value,node);return frames;}
      record(fmt(previous)+" < "+node.value,node);previous=node.value;
    }
    if(mode==="kth"&&output.length===k){result=String(node.value);record("Reached rank "+k,node);return frames;}
    node=node.right;
  }
  result=mode==="validate-inorder"?"true":mode==="kth"?"Rank out of range":output.join(", ");record("Finished");return frames;
}
