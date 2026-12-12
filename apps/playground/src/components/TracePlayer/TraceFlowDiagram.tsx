import { ReactFlow, Handle, Position, MarkerType, type Node, type Edge, type NodeProps } from "@xyflow/react";
import { motion, useReducedMotion } from "motion/react";
import "@xyflow/react/dist/style.css";
import "./TraceFlowDiagram.css";

export type TraceFlowNode = Node<{ label: string; annotation?: string; active?: boolean; missing?: boolean; horizontal?: boolean }, "trace">;
function TraceCard({ data }: NodeProps<TraceFlowNode>) {
  const reduced = useReducedMotion();
  return <div className="trace-flow-card">
    <Handle type="target" position={data.horizontal?Position.Left:Position.Top} isConnectable={false}/>
    <motion.div className="trace-flow-value" data-active={!!data.active} data-missing={!!data.missing}
      initial={false} animate={{scale:data.active&&!reduced?1.08:1}} transition={{duration:reduced?0:0.18}}>
      {data.label}
    </motion.div>
    {data.annotation && <small>{data.annotation}</small>}
    <Handle type="source" position={data.horizontal?Position.Right:Position.Bottom} isConnectable={false}/>
  </div>;
}
const nodeTypes = { trace: TraceCard };
export function traceEdge(source: string, target: string, directed = false): Edge {
  return { id: source + ":" + target, source, target, type:"straight",
    markerEnd: directed ? {type: MarkerType.ArrowClosed} : undefined };
}
/** Read-only diagram of algorithm state. The trace owns the data and playback. */
export function TraceFlowDiagram({nodes,edges,label,height=260}:{nodes:TraceFlowNode[];edges:Edge[];label:string;height?:number}){
  if (!nodes.length) return <p>Empty {label.toLowerCase()}</p>;
  return <div role="group" aria-label={label} style={{width:"100%",height,minWidth:0}}>
    <ReactFlow<TraceFlowNode,Edge> nodes={nodes} edges={edges} nodeTypes={nodeTypes}
      fitView fitViewOptions={{padding:0.2}} minZoom={0.1}
      nodesDraggable={false} nodesConnectable={false} elementsSelectable={false}
      nodesFocusable={false} edgesFocusable={false} zoomOnScroll={false}
      preventScrolling={false} deleteKeyCode={null} colorMode="system"/>
  </div>;
}
