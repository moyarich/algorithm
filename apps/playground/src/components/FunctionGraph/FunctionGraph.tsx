import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import JXG from "jsxgraph";
import katex from "katex";
import "katex/dist/katex.min.css";
import { Eye, EyeOff, Maximize, Minimize, MoveHorizontal, MoveVertical, Plus, Minus, RotateCcw } from "lucide-react";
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

export type GraphSidebarConfig = {
  /** Fields to display, in order. Defaults to the equation only. */
  fields?: readonly ("label" | "equation" | "description" | "domain")[];
  /** Restrict sidebar rows without removing plotted functions. */
  ids?: readonly string[];
  showColor?: boolean;
  showVisibility?: boolean;
  /** Initial sidebar size as a percentage of the available space (15–60). */
  initialWidth?: number;
  resizable?: boolean;
};

const clampSidebar = (size: number) => Math.min(60, Math.max(15, Number.isFinite(size) ? size : 30));

const defaultSidebarFields = ["equation"] as const;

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
  const objects = useRef(new Map<string, { setAttribute: (attributes: { visible: boolean }) => unknown }[]>());
  const [hidden, setHidden] = useState<string[]>([]);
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
    for (const value of values) {
      const visible = !hiddenRef.current.includes(value.id);
      const min = value.domain?.[0] ?? -Infinity;
      const max = value.domain?.[1] ?? Infinity;
      const attributes = { strokeColor: value.color, strokeWidth: 2.5, highlight: false, visible };
      if (value.integerOnly) {
        const first = Math.max(-100, Math.ceil(min));
        const last = Math.min(170, Math.floor(max));
        const points = Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => first + i)
          .filter(x => Number.isFinite(value.evaluate(x)))
          .map(x => board.create("point", [x, value.evaluate(x)], { ...attributes, name: "", fixed: true, size: 2.5, fillColor: value.color }));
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
    for (const [id, items] of objects.current) for (const item of items) item.setAttribute({ visible: !hidden.includes(id) });
    boardRef.current?.update();
  }, [hidden]);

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
  const sidebarFields = sidebarConfig.fields ?? defaultSidebarFields;
  const hasSidebar = sidebar !== false && sidebarValues.length > 0;
  const resizable = hasSidebar && sidebarConfig.resizable !== false;

  return <div ref={container} style={{ "--graph-sidebar-size": `${sidebarSize}%` } as CSSProperties} className={`function-graph${expanded ? " function-graph-expanded" : ""}${hasSidebar ? "" : " function-graph-no-sidebar"}${stacked ? " function-graph-stacked" : ""}${resizable ? " function-graph-resizable" : ""}`}>
    {hasSidebar && <aside id={`function-graph-sidebar-${id}`} className="function-graph-sidebar" aria-label="Graph expressions">
      {sidebarValues.map(value => {
        const visible = !hidden.includes(value.id);
        const Icon = visible ? Eye : EyeOff;
        return <div className="function-graph-expression" key={value.id}>
          {sidebarConfig.showColor !== false && <span className="function-graph-dot" style={{ background: value.color, opacity: visible ? 1 : 0.25 }} />}
          <div className="function-graph-fields">
            {sidebarFields.map(field => {
              if (field === "equation") return <span key={field} className="function-graph-equation" title={value.label} dangerouslySetInnerHTML={{ __html: katex.renderToString(value.equation, { throwOnError: false, trust: false, output: "htmlAndMathml" }) }} />;
              if (field === "label") return <span key={field} className="function-graph-label">{value.label}</span>;
              if (field === "description") return value.description ? <span key={field} className="function-graph-detail">{value.description}</span> : null;
              if (!value.domain) return null;
              const [min, max] = value.domain;
              const latex = max === undefined ? String.raw`x \ge ${min}` : String.raw`${min} \le x \le ${max}`;
              return <span key={field} className="function-graph-detail" dangerouslySetInnerHTML={{ __html: katex.renderToString(latex, { throwOnError: false, trust: false }) }} />;
            })}
          </div>
          {sidebarConfig.showVisibility !== false && <button type="button" aria-label={value.label} aria-pressed={visible} title={visible ? "Hide curve" : "Show curve"}
            onClick={() => setHidden(previous => visible ? [...previous, value.id] : previous.filter(id => id !== value.id))}><Icon size={19} /></button>}
        </div>;
      })}
    </aside>}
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
