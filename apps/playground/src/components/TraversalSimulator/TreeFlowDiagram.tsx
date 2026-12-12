import { ReactFlow, Handle, Position, type Node, type NodeProps, type Edge } from "@xyflow/react";
import { motion, useReducedMotion } from "motion/react";
import "@xyflow/react/dist/style.css";
import "./TreeFlowDiagram.css";
import type { TreeRow } from "./TreeModel.js";

type TreeFlowNode = Node<{ label: number; active: boolean; visited: boolean; rejected: boolean; order?: number; returned?: number }, "tree">;

function TreeFlowCard({ data }: NodeProps<TreeFlowNode>) {
  const reduced = useReducedMotion();
  return <div className="tree-flow-node">
    <Handle type="target" position={Position.Top} isConnectable={false} />
    <motion.div className="tree-flow-value" data-active={data.active} data-visited={data.visited} data-rejected={data.rejected}
      initial={false}
      animate={{ scale: data.active && !reduced ? 1.12 : 1 }}
      transition={{ duration: reduced ? 0 : 0.18 }}>
      {data.label}
    </motion.div>
    {data.order !== undefined && <span className="tree-flow-order">#{data.order}</span>}
    {data.returned !== undefined && <span className="tree-flow-return">ret {data.returned}</span>}
    <Handle type="source" position={Position.Bottom} isConnectable={false} />
  </div>;
}

const nodeTypes = { tree: TreeFlowCard };

/** Read-only rendering of a trace frame; playback remains owned by TracePlayer. */
export function TreeFlowDiagram({ nodes, active, returned = {}, highlighted = [], numbered = [], rejected }: {
  nodes: TreeRow[];
  active: number | null;
  returned?: Record<number, number>;
  highlighted?: readonly number[];
  numbered?: readonly number[];
  rejected?: number;
}) {
  if (!nodes.length) return <p>Empty tree</p>;
  const byId = new Map(nodes.map(node => [node.id, node]));
  const flowNodes: TreeFlowNode[] = [];
  const edges: Edge[] = [];
  let column = 0;
  let maxDepth = 0;
  function place(id: number | null, depth: number) {
    if (id === null) return;
    const node = byId.get(id);
    if (!node) return;
    place(node.left, depth + 1);
    flowNodes.push({
      id: String(id), type: "tree",
      position: { x: column++ * 88, y: depth * 90 },
      data: { label: node.value, active: active === id, visited: highlighted.includes(id), rejected: rejected === id, order: numbered.includes(id) ? numbered.indexOf(id) + 1 : undefined, returned: returned[id] },
      ariaLabel: "Node " + node.value + (active === id ? ", current" : "") + (rejected === id ? ", rejected" : highlighted.includes(id) ? ", visited" : ""),
    });
    maxDepth = Math.max(maxDepth, depth);
    place(node.right, depth + 1);
    for (const side of ["left", "right"] as const) {
      if (node[side] !== null) edges.push({
        id: id + "-" + side, source: String(id), target: String(node[side]),
        label: side === "left" ? "L" : "R", type: "straight",
      });
    }
  }
  place(nodes[0].id, 0);
  return <div className="tree-flow-diagram" style={{ height: Math.max(220, (maxDepth + 1) * 90 + 30) }}>
    <ReactFlow<TreeFlowNode, Edge>
      nodes={flowNodes} edges={edges} nodeTypes={nodeTypes}
      fitView fitViewOptions={{ padding: 0.18 }}
      nodesDraggable={false} nodesConnectable={false} elementsSelectable={false}
      edgesFocusable={false} zoomOnScroll={false} panOnDrag={false}
      preventScrolling={false} zoomOnDoubleClick={false}
      deleteKeyCode={null} colorMode="system"
      aria-label="Binary tree traversal diagram"
    />
  </div>;
}
