import type { ReactNode } from "react";
import { edgeGeometry, type Point } from "./DiagramEdgeGeometry.js";
import "./simulator.css";

export function DiagramArrow({ id }: { id: string }) {
  return <defs><marker id={id} markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="currentColor"/></marker></defs>;
}

export function DiagramEdge({ from, to, radius = 18, marker, offset = 0, active = false, label, selfLoop = true }: { from: Point; to: Point; radius?: number; marker?: string; offset?: number; active?: boolean; label?: ReactNode; selfLoop?: boolean }) {
  const geometry = edgeGeometry(from,to,radius,!!marker,offset,selfLoop);
  if (!geometry.path) return null;
  return <g><path d={geometry.path} className="simulator-diagram-edge" data-active={active} markerEnd={marker?"url(#"+marker+")":undefined}/>
    {label!==undefined&&<text x={geometry.label[0]} y={geometry.label[1]} textAnchor="middle" fill="currentColor" fontSize={12}>{label}</text>}
  </g>;
}
