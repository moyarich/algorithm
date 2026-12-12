import { TraceFlowDiagram, traceEdge, type TraceFlowNode } from "../TracePlayer/TraceFlowDiagram.js";
import { inspectChain, type Link, type ListNode } from "./ListModel.js";

export function ListNodeTable({ nodes, doubly = false }: { nodes: readonly ListNode[]; doubly?: boolean }) {
  return <table aria-label="Node objects and references"><thead><tr><th>Identity</th><th>Value</th>{doubly&&<th>Prev</th>}<th>Next</th></tr></thead><tbody>{nodes.map((node,i)=><tr key={i}><td>#{i}</td><td>{node.value}</td>{doubly&&<td>{node.prev??"None"}</td>}<td>{node.next??"None"}</td></tr>)}</tbody></table>;
}

export function ListChain({ nodes, head }: { nodes: readonly ListNode[]; head: Link }) {
  const { ids, cycle } = inspectChain(nodes, head);
  return <p>Reachable chain: {[...ids.map(id=>nodes[id].value+" (#"+id+")"),cycle===null?"None":"Cycle to #"+cycle].join(" → ")}</p>;
}

/** Draw actual node identities and references, including detached nodes and cycles. */
export function ListFlow({nodes,refs={},doubly=false}:{nodes:readonly ListNode[];refs?:Record<string,Link>;doubly?:boolean}){
  const flowNodes:TraceFlowNode[]=nodes.map((node,i)=>({
    id:String(i),type:"trace",position:{x:(i%4)*175,y:Math.floor(i/4)*125},
    data:{label:node.value,horizontal:true,active:Object.values(refs).includes(i),
      annotation:["#"+i,...Object.entries(refs).filter(([,id])=>id===i).map(([name])=>name)].join(" · ")}
  }));
  const hasNull=nodes.some(n=>n.next===null);
  if(hasNull)flowNodes.push({id:"none",type:"trace",position:{x:Math.min(nodes.length,4)*175,y:Math.floor((nodes.length-1)/4)*125+65},data:{label:"None",horizontal:true,missing:true}});
  const edges=nodes.flatMap((node,i)=>{
    const next={...traceEdge(String(i),node.next===null?"none":String(node.next),true),id:"next:"+i,label:"next",type:node.next===i?"default":"smoothstep"};
    return doubly&&node.prev!==undefined&&node.prev!==null?[next,{...traceEdge(String(i),String(node.prev),true),id:"prev:"+i,label:"prev",type:"default"}]:[next];
  });
  return <TraceFlowDiagram nodes={flowNodes} edges={edges} label="Linked list references" height={Math.max(220,Math.ceil(nodes.length/4)*125+70)}/>;
}
