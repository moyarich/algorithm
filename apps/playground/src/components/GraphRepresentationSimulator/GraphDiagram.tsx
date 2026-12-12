import { ReactFlow, Handle, Position, MarkerType, type Node, type NodeProps, type Edge } from "@xyflow/react";
import { motion, useReducedMotion } from "motion/react";
import "@xyflow/react/dist/style.css";
import "./GraphDiagram.css";
import { vertexName, type Graph } from "./GraphModel.js";

type GraphNode = Node<{ label: string; active: boolean; visited: boolean; annotation?: string }, "vertex">;

function VertexCard({ data }: NodeProps<GraphNode>) {
  const reduced = useReducedMotion();
  return <div className="graph-flow-node">
    <Handle type="target" position={Position.Top} isConnectable={false}/>
    <motion.div className="graph-flow-value" data-active={data.active} data-visited={data.visited}
      initial={false} animate={{ scale: data.active && !reduced ? 1.1 : 1 }}
      transition={{ duration: reduced ? 0 : 0.18 }}>{data.label}</motion.div>
    {data.annotation && <span className="graph-flow-annotation">{data.annotation}</span>}
    <Handle type="source" position={Position.Bottom} isConnectable={false}/>
  </div>;
}
const nodeTypes = { vertex: VertexCard };

export function GraphDiagram({ graph, active = [], onSelect, weighted = false, labels = {}, path = [], visited = [], names, positions }: {
  graph: Graph;
  active?: readonly number[];
  onSelect?: (v: number) => void;
  weighted?: boolean;
  labels?: Record<number, string>;
  path?: readonly number[];
  visited?: readonly number[];
  names?: readonly string[];
  positions?: readonly (readonly [number, number])[];
}) {
  if (!graph.size) return <p>Empty graph</p>;
  const points = positions ?? (graph.size === 7
    ? [[42,100],[135,35],[135,165],[225,100],[315,100],[70,240],[200,240]]
    : Array.from({ length: graph.size }, (_, i) => [180 + 125 * Math.cos(i * 2 * Math.PI / graph.size), 135 + 100 * Math.sin(i * 2 * Math.PI / graph.size)]));
  const nodes: GraphNode[] = points.map(([x,y], i) => ({
    id: String(i), type: "vertex", position: { x: x - 22, y: y - 22 },
    data: { label: names?.[i] ?? vertexName(i), active: active.includes(i), visited: visited.includes(i), annotation: labels[i] },
    ariaLabel: "Vertex " + (names?.[i] ?? vertexName(i)) + (active.includes(i) ? ", highlighted" : ""),
    focusable: false,
  }));
  const edges: Edge[] = graph.edges.map(([a,b,w], i) => {
    const chosen = path.some((node,j) => j > 0 && ((path[j-1] === a && node === b) || (!graph.directed && path[j-1] === b && node === a)));
    const reciprocal = graph.directed && a !== b && graph.edges.some(([s,t]) => s === b && t === a);
    return {
      id: String(i), source: String(a), target: String(b),
      type: reciprocal || a === b ? "default" : "straight",
      label: weighted ? w ?? 1 : undefined,
      markerEnd: graph.directed ? { type: MarkerType.ArrowClosed, color: chosen ? "#2563eb" : "#64748b" } : undefined,
      style: { stroke: chosen ? "#2563eb" : "#64748b", strokeWidth: chosen ? 3 : 1.5 },
    };
  });
  return <section aria-label="Graph vertices and edges">
    <div className="graph-flow-diagram">
      <ReactFlow<GraphNode, Edge> nodes={nodes} edges={edges} nodeTypes={nodeTypes}
        fitView fitViewOptions={{ padding: 0.2 }}
        nodesDraggable={false} nodesConnectable={false} elementsSelectable={false}
        nodesFocusable={false} edgesFocusable={false}
        zoomOnScroll={false} panOnDrag={false} preventScrolling={false}
        zoomOnDoubleClick={false} deleteKeyCode={null} colorMode="system"
        onNodeClick={onSelect ? (_, node) => onSelect(Number(node.id)) : undefined}/>
    </div>
    {onSelect && <div className="graph-flow-select" role="group" aria-label="Select a vertex">
      {nodes.map(node => <button type="button" key={node.id}
        aria-pressed={node.data.active} onClick={() => onSelect(Number(node.id))}>{node.data.label}</button>)}
    </div>}
  </section>;
}
