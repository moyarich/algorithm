import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import JXG from "jsxgraph";
import { FunctionGraphSidebar, type GraphSidebarConfig } from "./FunctionGraphSidebar.js";
export type { GraphSidebarConfig } from "./FunctionGraphSidebar.js";
export type { GraphTextField } from "./GraphValueText.js";
import { Maximize, Minimize, MoveHorizontal, MoveVertical, Plus, Minus, RotateCcw } from "lucide-react";
import "./FunctionGraph.css";

export type GraphValue = {
  id: string;
  label: string;
  /** LaTeX expression displayed in the sidebar. */
  equation: string;
  color: string;
  description?: string;
  evaluate: (x: number) => number;
  domain?: readonly [number, number?];
  integerOnly?: boolean;
};

const clampSidebar = (size: number) => Math.min(60, Math.max(15, Number.isFinite(size) ? size : 30));

const defaultBounds: [number, number, number, number] = [-4, 24, 24, -6];

export function FunctionGraph({ values, bounds = defaultBounds, sidebar }: {
  values: readonly GraphValue[];
  bounds?: [number, number, number, number];
  sidebar?: GraphSidebarConfig | false;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const container = useRef<HTMLDivElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const boardRef = useRef<ReturnType<typeof JXG.JSXGraph.initBoard> | null>(null);
  const objects = useRef(new Map<string, { setAttribute: (attributes: { visible: boolean; strokeOpacity?: number; strokeWidth?: number; fillOpacity?: number; dash?: number }) => unknown }[]>());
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
  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;

  useEffect(() => {
    if (!graph.current) return;
    const board = JXG.JSXGraph.initBoard(graph.current.id, {
      boundingbox: [...bounds], axis: true, grid: true,
      keepaspectratio: false, showNavigation: false, showCopyright: false,
      pan: { enabled: true, needShift: false },
      zoom: { wheel: true, needShift: false, pinchHorizontal: true, pinchVertical: true },
    });
    boardRef.current = board;
    const entries = objects.current;
    for (const [index, value] of values.entries()) {
      const visible = !hiddenRef.current.includes(value.id);
      const min = value.domain?.[0] ?? -Infinity;
      const max = value.domain?.[1] ?? Infinity;
      const attributes = { strokeColor: value.color, strokeWidth: 2.5, strokeOpacity: 0.85, highlight: false, visible, dash: index === 0 ? 0 : 1 + (index - 1) % 6 };
      if (value.integerOnly) {
        const first = Math.max(-100, Math.ceil(min));
        const last = Math.min(170, Math.floor(max));
        const points = Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => first + i)
          .filter(x => Number.isFinite(value.evaluate(x)))
          .map(x => board.create("point", [x, value.evaluate(x)], { ...attributes, name: "", fixed: true, size: 3, fillColor: value.color, fillOpacity: 0.15, dash: 0 }));
        entries.set(value.id, points);
      } else {
        const curve = board.create("functiongraph", [(x: number) => x >= min && x <= max ? value.evaluate(x) : NaN], attributes);
        if (!Array.isArray(curve) && "setAttribute" in curve) entries.set(value.id, [curve]);
        else throw new Error("Expected a JSXGraph function curve");
      }
    }
    const observer = new ResizeObserver(() => {
      if (graph.current?.clientWidth && graph.current.clientHeight) {
        board.resizeContainer(graph.current.clientWidth, graph.current.clientHeight);
      }
    });
    observer.observe(graph.current);
    return () => { observer.disconnect(); entries.clear(); JXG.JSXGraph.freeBoard(board); boardRef.current = null; };
  }, [values, bounds]);

  useEffect(() => {
    for (const [id, items] of objects.current) {
      const emphasized = focused === id && !hidden.includes(id);
      const index = values.findIndex(value => value.id === id);
      const integerOnly = values[index]?.integerOnly;
      const dash = integerOnly || emphasized || index <= 0 ? 0 : 1 + (index - 1) % 6;
      const dimmed = focused !== null && focused !== id && !hidden.includes(focused);
      for (const item of items) item.setAttribute({ visible: !hidden.includes(id), strokeOpacity: dimmed ? 0.12 : emphasized ? 1 : 0.85, strokeWidth: emphasized ? 4 : 2.5, dash, ...(integerOnly ? { fillOpacity: dimmed ? 0.02 : 0.15 } : {}) });
    }
    boardRef.current?.update();
  }, [hidden, focused, values, bounds]);

  const zoom = (factor: number) => {
    const board = boardRef.current;
    if (!board) return;
    const [left, top, right, bottom] = board.getBoundingBox();
    const cx = (left + right) / 2, cy = (top + bottom) / 2;
    const dx = (right - left) / 2 * (axis === "y" ? 1 : factor);
    const dy = (top - bottom) / 2 * (axis === "x" ? 1 : factor);
    board.setBoundingBox([cx - dx, cy + dy, cx + dx, cy - dy], false);
  };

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
      <div role="img" aria-label="Interactive Cartesian graph" className="function-graph-viewport"><div id={`function-graph-${id}`} ref={graph} className="jxgbox function-graph-board" /></div>
      <button className="function-graph-expand" type="button" aria-label={expanded ? "Exit fullscreen" : "Fullscreen"} onClick={() => setExpanded(v => !v)}>{expanded ? <Minimize size={20}/> : <Maximize size={20}/>}</button>
      <div className="function-graph-controls" role="group" aria-label="Graph navigation">
        <button type="button" aria-label="Horizontal zoom" aria-pressed={axis === "x"} onClick={() => setAxis(v => v === "x" ? "both" : "x")}><MoveHorizontal size={19}/></button>
        <button type="button" aria-label="Vertical zoom" aria-pressed={axis === "y"} onClick={() => setAxis(v => v === "y" ? "both" : "y")}><MoveVertical size={19}/></button>
        <button type="button" aria-label="Zoom in" onClick={() => zoom(0.8)}><Plus size={19}/></button>
        <button type="button" aria-label="Zoom out" onClick={() => zoom(1.25)}><Minus size={19}/></button>
        <button type="button" aria-label="Reset view" onClick={() => boardRef.current?.setBoundingBox([...bounds], false)}><RotateCcw size={18}/></button>
      </div>
    </div>
  </div>;
}
