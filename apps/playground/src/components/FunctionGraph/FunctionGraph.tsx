import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useMemo } from "react";
import { useGraphSidebarResize } from "./useGraphSidebarResize.js";
import { FunctionGraphDivider } from "./FunctionGraphDivider.js";
import { compileGraphValue } from "./compileGraphValue.js";
import { defaultBounds, zoomBounds } from "./graphViewport.js";
import type { GraphValue, GraphBounds } from "./graphTypes.js";
export { compileGraphValue } from "./compileGraphValue.js";
export type { GraphValue, CompiledGraphValue } from "./graphTypes.js";
import { FunctionGraphCanvas } from "./FunctionGraphCanvas.js";
import { FunctionGraphSidebar, type GraphSidebarConfig } from "./FunctionGraphSidebar.js";
export type { GraphSidebarConfig } from "./FunctionGraphSidebar.js";
export type { GraphTextField } from "./GraphValueText.js";
import { Maximize, Minimize, MoveHorizontal, MoveVertical, Plus, Minus, RotateCcw } from "lucide-react";
import "./FunctionGraph.css";

export function FunctionGraph({ values: inputValues, bounds = defaultBounds, sidebar, showCoordinates = true, showEndpoints = true }: {
  values: readonly GraphValue[];
  bounds?: [number, number, number, number];
  sidebar?: GraphSidebarConfig | false;
  showCoordinates?: boolean;
  showEndpoints?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const container = useRef<HTMLDivElement>(null);
  const values = useMemo(() => inputValues.map(compileGraphValue), [inputValues]);
  const [view, setView] = useState<GraphBounds>(() => [...bounds]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [focused, setFocused] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const { sidebarSize, setSidebarSize, stacked, resizeDrag } = useGraphSidebarResize(container, sidebar ? sidebar.initialWidth : undefined);
  const [axis, setAxis] = useState<"both" | "x" | "y">("both");
  const zoom = (factor: number) => setView(v => zoomBounds(v, factor, axis));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setExpanded(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const sidebarConfig = sidebar === false ? {} : sidebar ?? {};
  const sidebarValues = values.filter(value => !sidebarConfig.ids || sidebarConfig.ids.includes(value.id));
  const hasSidebar = sidebar !== false && sidebarValues.length > 0;
  const resizable = hasSidebar && sidebarConfig.resizable !== false;

  return <div ref={container} style={{ "--graph-sidebar-size": `${sidebarSize}%` } as CSSProperties} className={`function-graph${expanded ? " function-graph-expanded" : ""}${hasSidebar ? "" : " function-graph-no-sidebar"}${stacked ? " function-graph-stacked" : ""}${resizable ? " function-graph-resizable" : ""}`}>
    {hasSidebar && <FunctionGraphSidebar id={`function-graph-sidebar-${id}`} values={sidebarValues} config={sidebarConfig} hidden={hidden} onFocusCurve={setFocused} onToggle={id => setHidden(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id])} />}
    {resizable && <FunctionGraphDivider id={id} container={container} sidebarSize={sidebarSize} setSidebarSize={setSidebarSize} stacked={stacked} resizeDrag={resizeDrag} initialWidth={sidebarConfig.initialWidth ?? 30} />}
    <div className="function-graph-main">
      <div role="img" aria-label="Interactive Cartesian graph" className="function-graph-viewport"><FunctionGraphCanvas values={values} hidden={hidden} focused={focused} view={view} setView={setView} axis={axis} showCoordinates={showCoordinates} showEndpoints={showEndpoints} tooltipFields={sidebarConfig.tooltipFields} /></div>
      <button className="function-graph-expand" type="button" aria-label={expanded ? "Exit fullscreen" : "Fullscreen"} onClick={() => setExpanded(v => !v)}>{expanded ? <Minimize size={20}/> : <Maximize size={20}/>}</button>
      <div className="function-graph-controls" role="group" aria-label="Graph navigation">
        <button type="button" aria-label="Horizontal zoom" aria-pressed={axis === "x"} onClick={() => setAxis(v => v === "x" ? "both" : "x")}><MoveHorizontal size={19}/></button>
        <button type="button" aria-label="Vertical zoom" aria-pressed={axis === "y"} onClick={() => setAxis(v => v === "y" ? "both" : "y")}><MoveVertical size={19}/></button>
        <button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)}><Plus size={19}/></button>
        <button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)}><Minus size={19}/></button>
        <button type="button" aria-label="Reset view" onClick={() => setView([...bounds])}><RotateCcw size={18}/></button>
      </div>
    </div>
  </div>;
}
