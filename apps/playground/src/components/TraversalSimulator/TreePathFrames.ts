import type { TreeNode } from "./TreeModel.js";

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
