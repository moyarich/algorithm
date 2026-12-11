import { createListNodes, type Link, type ListNode as Node } from "./ListModel.js";

type Frame = { note: string; nodes: Node[]; refs: Record<string,Link>; writes: number; slots?: (string|null)[] };
export type Mode = "construct" | "alias" | "array-move" | "list-move" | "doubly" | "circular";
export function reorderFrames(values:readonly string[],from:number,to:number,linked:boolean):Frame[]{
  const nodes:Node[]=createListNodes(values);
  const refs:Record<string,Link>={head:values.length?0:null};
  const slots:(string|null)[]=[...values];
  const frames:Frame[]=[];
  let writes=0;
  const record=(note:string)=>frames.push({note,nodes:nodes.map(n=>({...n})),refs:{...refs},writes,...(!linked?{slots:[...slots]}:{})});
  record("Initial playlist");
  if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||from<0||to<0||from>=values.length||to>=values.length){record("No move");return frames;}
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

