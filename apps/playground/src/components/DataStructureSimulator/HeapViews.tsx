import { AnimatedSequence } from "../TracePlayer/AnimatedSequence.js";
import { TraceFlowDiagram, traceEdge, type TraceFlowNode } from "../TracePlayer/TraceFlowDiagram.js";

type HeapTreeProps = { values: readonly (number|string|null)[]; active?: readonly number[]; indexed?: boolean; label?: string };

export function HeapTree({values,active=[],indexed=false,label="Binary tree"}:HeapTreeProps){
  const depth=Math.floor(Math.log2(Math.max(1,values.length)))+1;
  const width=Math.max(360,2**(depth-1)*54),height=depth*64+12;
  const position=(i:number):[number,number]=>{const d=Math.floor(Math.log2(i+1));return [(i+1-2**d+0.5)*width/2**d,30+d*64];};
  const nodes:TraceFlowNode[]=values.map((value,i)=>{const [x,y]=position(i);return {id:String(i),type:"trace",position:{x:x-26,y},data:{label:String(value??"gap"),active:active.includes(i),missing:value===null,annotation:indexed?"i="+i:undefined}};});
  const edges=values.flatMap((value,i)=>{const parent=Math.floor((i-1)/2);return i&&value!==null&&values[parent]!==null?[traceEdge(String(parent),String(i))]:[];});
  return <TraceFlowDiagram nodes={nodes} edges={edges} label={label} height={Math.max(190,height+40)}/>;
}

export function HeapArray({values,active=[]}:{values:readonly (string|number|null)[];active?:readonly number[]}){
  return <AnimatedSequence values={values.map(value=>value??"—")} highlighted={active} label="Level-order array"/>;
}
