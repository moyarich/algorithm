import { useEffect, useId, useRef, useState } from "react";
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
  evaluate: (x: number) => number;
  domain?: readonly [number, number?];
  integerOnly?: boolean;
};

const defaultBounds: [number, number, number, number] = [-4, 24, 24, -6];

export function FunctionGraph({ values, bounds = defaultBounds }: {
  values: readonly GraphValue[];
  bounds?: [number, number, number, number];
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const container = useRef<HTMLDivElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const boardRef = useRef<ReturnType<typeof JXG.JSXGraph.initBoard> | null>(null);
  const objects = useRef(new Map<string, { setAttribute: (attributes: { visible: boolean }) => unknown }[]>());
  const [hidden, setHidden] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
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

  return <div ref={container} className={`function-graph${expanded ? " function-graph-expanded" : ""}`}>
    <aside className="function-graph-sidebar" aria-label="Graph expressions">
      {values.map(value => {
        const visible = !hidden.includes(value.id);
        const Icon = visible ? Eye : EyeOff;
        return <div className="function-graph-expression" key={value.id}>
          <span className="function-graph-dot" style={{ background: value.color, opacity: visible ? 1 : 0.25 }} />
          <span className="function-graph-equation" title={value.label} dangerouslySetInnerHTML={{ __html: katex.renderToString(value.equation, { throwOnError: false, trust: false, output: "htmlAndMathml" }) }} />
          <button type="button" aria-label={value.label} aria-pressed={visible} title={visible ? "Hide curve" : "Show curve"}
            onClick={() => setHidden(previous => visible ? [...previous, value.id] : previous.filter(id => id !== value.id))}><Icon size={19} /></button>
        </div>;
      })}
    </aside>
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
