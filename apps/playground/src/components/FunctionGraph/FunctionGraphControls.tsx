import { Maximize, Minimize, MoveHorizontal, MoveVertical, Plus, Minus, RotateCcw } from "lucide-react";
import type { GraphAxis } from "./graphTypes.js";

export function FunctionGraphControls({ expanded, axis, onToggleFullscreen, onToggleAxis, onZoom, onReset }: {
  expanded: boolean;
  axis: GraphAxis;
  onToggleFullscreen: () => void;
  onToggleAxis: (axis: "x" | "y") => void;
  onZoom: (factor: number) => void;
  onReset: () => void;
}) {
  return <>
      <button className="function-graph-expand" type="button" aria-label={expanded ? "Exit fullscreen" : "Fullscreen"} onClick={onToggleFullscreen}>{expanded ? <Minimize size={20}/> : <Maximize size={20}/>}</button>
      <div className="function-graph-controls" role="group" aria-label="Graph navigation">
        <button type="button" aria-label="Horizontal zoom" aria-pressed={axis === "x"} onClick={() => onToggleAxis("x")}><MoveHorizontal size={19}/></button>
        <button type="button" aria-label="Vertical zoom" aria-pressed={axis === "y"} onClick={() => onToggleAxis("y")}><MoveVertical size={19}/></button>
        <button type="button" aria-label="Zoom in" onClick={() => onZoom(0.8)}><Plus size={19}/></button>
        <button type="button" aria-label="Zoom out" onClick={() => onZoom(1.25)}><Minus size={19}/></button>
        <button type="button" aria-label="Reset view" onClick={onReset}><RotateCcw size={18}/></button>
      </div>
  </>;
}
