import { useId, useRef, useState } from "react";
import { type Growth } from "./GrowthCount.js";
import "./GrowthComparison.css";

const curves: readonly { kind: Growth; label: string; description: string; color: string }[] = [
  { kind: "constant", label: "O(1)", description: "1", color: "#0891b2" },
  { kind: "binary", label: "O(log n)", description: "log₂(n)", color: "#16a34a" },
  { kind: "linear", label: "O(n)", description: "n", color: "#2563eb" },
  { kind: "n-log-n", label: "O(n log n)", description: "n × log₂(n)", color: "#7c3aed" },
  { kind: "square", label: "O(n²)", description: "n²", color: "#d97706" },
  { kind: "subsets", label: "O(2ⁿ)", description: "2ⁿ", color: "#dc2626" },
  { kind: "permutations", label: "O(n!)", description: "n!", color: "#db2777" },
];
// Plot representative mathematical functions, not rounded algorithm-specific counts.
export function growthValue(kind: Growth, n: number): number {
  switch (kind) {
    case "constant": return 1;
    case "binary": return Math.log2(n);
    case "linear": return n;
    case "n-log-n": return n * Math.log2(n);
    case "square": return n * n;
    case "subsets": return 2 ** n;
    case "permutations": return Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
    default: throw new RangeError("Not a comparison growth function");
  }
}

const initialView = { x: -2, y: -2, width: 26, height: 20 };
const plot = { left: 56, top: 16, width: 520, height: 400 };
const tickStep = (span: number) => {
  const raw = span / 6;
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].find(v => v * power >= raw) ?? 10) * power;
};
const ticks = (min: number, span: number) => {
  const step = tickStep(span);
  return Array.from({ length: Math.floor((min + span) / step) - Math.ceil(min / step) + 1 }, (_, i) => (Math.ceil(min / step) + i) * step);
};
const label = (v: number) => Number(v.toPrecision(5)).toLocaleString("en-US");

export function GrowthComparison() {
  const [visible, setVisible] = useState<Growth[]>(curves.map(c => c.kind));
  const [view, setView] = useState(initialView);
  const clipId = useId();
  const drag = useRef<{ x: number; y: number; view: typeof initialView; scale: number } | null>(null);
  const x = (n: number) => plot.left + (n - view.x) / view.width * plot.width;
  const y = (v: number) => plot.top + plot.height - (v - view.y) / view.height * plot.height;
  const zoom = (factor: number) => setView(v => {
    const width = Math.min(104, Math.max(1.625, v.width * factor));
    const height = width * initialView.height / initialView.width;
    return { x: v.x + (v.width - width) / 2, y: v.y + (v.height - height) / 2, width, height };
  });
  const pan = (dx: number, dy: number) => setView(v => ({ ...v, x: v.x + dx * v.width / 4, y: v.y + dy * v.height / 4 }));
  const toggle = (kind: Growth) => setVisible(v => v.includes(kind) ? v.filter(k => k !== kind) : [...v, kind]);
  const samples = (kind: Growth) => {
    const start = Math.max(1, view.x);
    const end = view.x + view.width;
    if (end < start) return [];
    if (kind === "permutations") return Array.from({ length: Math.max(0, Math.min(170, Math.floor(end)) - Math.ceil(start) + 1) }, (_, i) => Math.ceil(start) + i);
    return Array.from({ length: 521 }, (_, i) => start + (end - start) * i / 520);
  };
  return (
    <section className="simulator-panel growth-comparison" aria-label="Complexity growth comparison">
      <div className="growth-graph-layout">
        <div className="growth-graph-legend" role="group" aria-label="Growth functions">
          {curves.map(curve => <button key={curve.kind} type="button" aria-pressed={visible.includes(curve.kind)} onClick={() => toggle(curve.kind)} aria-label={curve.label}>
            <span className="growth-curve-dot" style={{ backgroundColor: curve.color }} />
            <span><strong>{curve.label}</strong><small>y = {curve.description}</small></span>
          </button>)}
        </div>
        <div className="growth-graph-plot">
          <svg viewBox="0 0 592 450" role="img" aria-label="Big O Cartesian growth graph"
            onPointerDown={event => {
              if (event.button !== 0) return;
              const scale = event.currentTarget.getBoundingClientRect().width / 592;
              if (!scale) return;
              drag.current = { x: event.clientX, y: event.clientY, view, scale };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event => {
              const d = drag.current;
              if (!d) return;
              setView({ ...d.view, x: d.view.x - (event.clientX - d.x) / d.scale / plot.width * d.view.width, y: d.view.y + (event.clientY - d.y) / d.scale / plot.height * d.view.height });
            }}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
            onLostPointerCapture={() => { drag.current = null; }}>
            <defs><clipPath id={clipId}><rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} /></clipPath></defs>
            <g clipPath={`url(#${clipId})`}>
              {ticks(view.x, view.width).map(v => <line key={v} x1={x(v)} x2={x(v)} y1={plot.top} y2={plot.top + plot.height} stroke="currentColor" opacity={0.13} />)}
              {ticks(view.y, view.height).map(v => <line key={v} x1={plot.left} x2={plot.left + plot.width} y1={y(v)} y2={y(v)} stroke="currentColor" opacity={0.13} />)}
              <line x1={x(0)} x2={x(0)} y1={plot.top} y2={plot.top + plot.height} stroke="currentColor" opacity={0.65} />
              <line x1={plot.left} x2={plot.left + plot.width} y1={y(0)} y2={y(0)} stroke="currentColor" opacity={0.65} />
              {curves.filter(c => visible.includes(c.kind)).map(c => {
                const points = samples(c.kind).map(n => ({ n, value: growthValue(c.kind, n) }));
                // Stop shortly after leaving the viewport to avoid enormous SVG coordinates.
                const limit = view.y + view.height * 2;
                const firstOutside = points.findIndex(p => p.value > limit);
                const shown = firstOutside < 0 ? points : points.slice(0, firstOutside + 1);
                return <g key={c.kind} aria-label={c.label}>
                  {c.kind === "permutations" ? shown.filter(p => p.value <= limit).map(p => <circle key={p.n} cx={x(p.n)} cy={y(p.value)} r={3.5} fill={c.color} />) :
                    <polyline points={shown.map(p => `${x(p.n)},${y(Math.min(p.value, Number.MAX_SAFE_INTEGER))}`).join(" ")} fill="none" stroke={c.color} strokeWidth={2.5} />}
                </g>;
              })}
            </g>
            {ticks(view.x, view.width).map(v => <text key={v} x={x(v)} y={432} textAnchor="middle" fontSize="11" fill="currentColor">{label(v)}</text>)}
            {ticks(view.y, view.height).map(v => <text key={v} x={48} y={y(v) + 4} textAnchor="end" fontSize="11" fill="currentColor">{label(v)}</text>)}
            <text x={316} y={448} textAnchor="middle" fontSize="11" fill="currentColor">Input size (n)</text>
          </svg>
          <div className="growth-comparison-actions" role="group" aria-label="Graph navigation">
            <button type="button" onClick={() => zoom(0.5)}>Zoom in</button>
            <button type="button" onClick={() => zoom(2)}>Zoom out</button>
            <button type="button" aria-label="Pan left" onClick={() => pan(-1, 0)}>←</button>
            <button type="button" aria-label="Pan right" onClick={() => pan(1, 0)}>→</button>
            <button type="button" aria-label="Pan up" onClick={() => pan(0, 1)}>↑</button>
            <button type="button" aria-label="Pan down" onClick={() => pan(0, -1)}>↓</button>
            <button type="button" onClick={() => setView(initialView)}>Reset view</button>
          </div>
        </div>
      </div>
      <small>Toggle functions to compare them without changing the axes. Drag the graph to pan. The curves show representative growth functions for n ≥ 1, not measured time. Factorial is shown at integer inputs.</small>
    </section>
  );
}
