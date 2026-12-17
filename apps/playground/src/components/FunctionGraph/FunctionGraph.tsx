import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useMemo } from "react";
import { parse } from "mathjs";
import { FunctionGraphCanvas, zoomBounds, type GraphBounds } from "./FunctionGraphCanvas.js";
import { FunctionGraphSidebar, type GraphSidebarConfig } from "./FunctionGraphSidebar.js";
export type { GraphSidebarConfig } from "./FunctionGraphSidebar.js";
export type { GraphTextField } from "./GraphValueText.js";
import { Maximize, Minimize, MoveHorizontal, MoveVertical, Plus, Minus, RotateCcw } from "lucide-react";
import "./FunctionGraph.css";

export type GraphValue = {
  id: string;
  label: string;
  /** LaTeX expression displayed in the sidebar. */
  equation?: string;
  expression?: string;
  color: string;
  description?: string;
  evaluate?: (x: number) => number;
  domain?: readonly [number, number?];
  /** If true, only integer input values are plotted. */
  integerOnly?: boolean;
  openStart?: boolean;
  openEnd?: boolean;
};

export type CompiledGraphValue = GraphValue & { equation: string; evaluate: (x: number) => number };

export function compileGraphValue(value: GraphValue): CompiledGraphValue {
  if (value.expression !== undefined) {
    try {
      const source = value.expression.trim().replace(/^y\s*=\s*/, "");
      const match = source.match(/^(.*?)\s*\{\s*(.*?)\s*\}$/);
      const node = parse(match ? match[1] : source);
      const constraint = match ? parse(match[2]).compile() : null;
      const compiled = node.compile();
      return { ...value, equation: value.equation ?? "y = " + node.toTex() + (match ? " \\quad " + parse(match[2]).toTex() : ""), evaluate: x => {
        try {
          if (constraint && constraint.evaluate({ x }) !== true) return NaN;
          const result: unknown = compiled.evaluate({ x });
          return typeof result === "number" ? result : NaN;
        } catch { return NaN; }
      } };
    } catch { return { ...value, equation: value.equation ?? value.expression, evaluate: () => NaN }; }
  }
  return { ...value, equation: value.equation ?? "", evaluate: value.evaluate ?? (() => NaN) };
}

const clampSidebar = (size: number) => Math.min(60, Math.max(15, Number.isFinite(size) ? size : 30));

const defaultBounds: [number, number, number, number] = [-4, 24, 24, -6];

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
  const [sidebarSize, setSidebarSize] = useState(() => clampSidebar(sidebar && sidebar.initialWidth !== undefined ? sidebar.initialWidth : 30));
  const [stacked, setStacked] = useState(false);
  const resizeDrag = useRef<{ position: number; size: number; extent: number; stacked: boolean } | null>(null);
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const update = () => setStacked(node.clientWidth <= 520);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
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
    {resizable && <div
      className="function-graph-divider"
      role="separator"
      tabIndex={0}
      aria-label="Resize graph sidebar"
      aria-controls={`function-graph-sidebar-${id}`}
      aria-orientation={stacked ? "horizontal" : "vertical"}
      aria-valuemin={15}
      aria-valuemax={60}
      aria-valuenow={Math.round(sidebarSize)}
      aria-valuetext={`${Math.round(sidebarSize)}%`}
      onPointerDown={event => {
        if (event.button !== 0 || !container.current) return;
        const extent = (stacked ? container.current.clientHeight : container.current.clientWidth) - 8;
        if (extent <= 0) return;
        resizeDrag.current = { position: stacked ? event.clientY : event.clientX, size: sidebarSize, extent, stacked };
        event.currentTarget.focus();
        event.currentTarget.setPointerCapture(event.pointerId);
        event.preventDefault();
      }}
      onPointerMove={event => {
        const drag = resizeDrag.current;
        if (!drag) return;
        const delta = (drag.stacked ? event.clientY : event.clientX) - drag.position;
        setSidebarSize(clampSidebar(drag.size + delta / drag.extent * 100));
      }}
      onPointerUp={() => { resizeDrag.current = null; }}
      onPointerCancel={() => { resizeDrag.current = null; }}
      onLostPointerCapture={() => { resizeDrag.current = null; }}
      onDoubleClick={() => setSidebarSize(clampSidebar(sidebarConfig.initialWidth ?? 30))}
      onKeyDown={event => {
        const decrease = stacked ? "ArrowUp" : "ArrowLeft";
        const increase = stacked ? "ArrowDown" : "ArrowRight";
        if (event.key === decrease || event.key === increase) {
          event.preventDefault();
          setSidebarSize(size => clampSidebar(size + (event.key === decrease ? -5 : 5)));
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          setSidebarSize(event.key === "Home" ? 15 : 60);
        }
      }}
    ><span aria-hidden="true" /></div>}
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
