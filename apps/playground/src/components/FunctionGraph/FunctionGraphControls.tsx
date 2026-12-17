import { Maximize, Minimize, MoveHorizontal, MoveVertical, Plus, Minus, RotateCcw } from "lucide-react";
import type { GraphAxis } from "./graphTypes.js";

export function FunctionGraphControls({ expanded, axis, onToggleFullscreen, onToggleAxis, onZoom, onReset, resetLabel = "Reset view" }: {
  expanded: boolean;
  axis: GraphAxis;
  onToggleFullscreen: () => void;
  onToggleAxis: (axis: "x" | "y") => void;
  onZoom: (factor: number) => void;
  onReset: () => void;
  resetLabel?: string;
}) {
  return <>
      <button className="function-graph-expand" type="button" aria-label={expanded ? "Exit fullscreen" : "Fullscreen"} title={expanded ? "Exit fullscreen" : "Fullscreen"} onClick={onToggleFullscreen}>{expanded ? <Minimize size={16} strokeWidth={1.75} aria-hidden="true"/> : <Maximize size={16} strokeWidth={1.75} aria-hidden="true"/>}</button>
      <div className="function-graph-controls" role="group" aria-label="Graph navigation">
        <button type="button" aria-label="Horizontal zoom" title="Horizontal zoom" aria-pressed={axis === "x"} onClick={() => onToggleAxis("x")}><MoveHorizontal size={16} strokeWidth={1.75} aria-hidden="true"/></button>
        <button type="button" aria-label="Vertical zoom" title="Vertical zoom" aria-pressed={axis === "y"} onClick={() => onToggleAxis("y")}><MoveVertical size={16} strokeWidth={1.75} aria-hidden="true"/></button>
        <span className="function-graph-control-separator" aria-hidden="true" />
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => onZoom(0.8)}><Plus size={16} strokeWidth={1.75} aria-hidden="true"/></button>
        <button type="button" aria-label="Zoom out" title="Zoom out" onClick={() => onZoom(1.25)}><Minus size={16} strokeWidth={1.75} aria-hidden="true"/></button>
        <span className="function-graph-control-separator" aria-hidden="true" />
        <button type="button" aria-label={resetLabel} title={resetLabel} onClick={onReset}><RotateCcw size={16} strokeWidth={1.75} aria-hidden="true"/></button>
      </div>
  </>;
}
