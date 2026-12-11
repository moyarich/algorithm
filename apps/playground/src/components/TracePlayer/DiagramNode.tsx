import type { ReactNode } from "react";
import "./simulator.css";

type DiagramNodeProps = {
  x: number;
  y: number;
  radius?: number;
  label: ReactNode;
  active?: boolean;
  rejected?: boolean;
  missing?: boolean;
  selected?: boolean;
  emphasized?: boolean;
  fontSize?: number;
  selectionLabel?: string;
  onSelect?: () => void;
  children?: ReactNode;
};

export function DiagramNode({ x, y, radius = 18, label, active = false, rejected = false, missing = false, selected = false, emphasized = false, fontSize, selectionLabel, onSelect, children }: DiagramNodeProps) {
  return <g className="simulator-diagram-node" role={onSelect ? "button" : undefined}
    tabIndex={onSelect ? 0 : undefined} aria-label={onSelect ? selectionLabel : undefined}
    aria-pressed={onSelect ? selected : undefined} onClick={onSelect}
    onKeyDown={onSelect ? event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect();
      }
    } : undefined}>
    <circle cx={x} cy={y} r={radius} className="simulator-diagram-circle"
      data-active={active} data-rejected={rejected} data-emphasized={emphasized}
      strokeDasharray={missing ? "4 3" : undefined}/>
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={fontSize} fill="currentColor">{label}</text>
    {children}
  </g>;
}
