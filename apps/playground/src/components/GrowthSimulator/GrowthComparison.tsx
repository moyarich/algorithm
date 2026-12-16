import { useState } from "react";
import { growthCount, type Growth } from "./GrowthCount.js";
import "./GrowthComparison.css";

const curves: readonly { kind: Growth; label: string; description: string; color: string }[] = [
  { kind: "constant", label: "O(1)", description: "One known position", color: "#0891b2" },
  { kind: "binary", label: "O(log n)", description: "Worst-case binary search probes", color: "#16a34a" },
  { kind: "linear", label: "O(n)", description: "Visit every item", color: "#2563eb" },
  { kind: "n-log-n", label: "O(n log n)", description: "Full passes over log-scale levels", color: "#7c3aed" },
  { kind: "square", label: "O(n²)", description: "Every ordered pair", color: "#d97706" },
  { kind: "subsets", label: "O(2ⁿ)", description: "Every inclusion/exclusion choice", color: "#dc2626" },
  { kind: "permutations", label: "O(n!)", description: "Every ordering", color: "#db2777" },
];
const maximum = 16;
const x = (n: number) => 52 + (n - 1) / (maximum - 1) * 492;
const countAt = (kind: Growth, n: number) => growthCount(kind, n, 1);

export function GrowthComparison() {
  const [n, setN] = useState(8);
  const [selected, setSelected] = useState<Growth | "basic" | "all">("basic");
  const [scale, setScale] = useState<"linear" | "log">("linear");
  const shown = selected === "all" ? curves : curves.filter(curve => selected === "basic" ? curve.kind === "constant" || curve.kind === "linear" : curve.kind === selected);
  const peak = Math.max(...shown.map(curve => countAt(curve.kind, maximum)));
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  const step = [1, 2, 5, 10].map(factor => factor * magnitude / 5).find(value => value * 5 >= peak) ?? magnitude * 2;
  const logTop = Math.max(1, Math.ceil(Math.log10(peak)));
  const ticks = scale === "linear" ? Array.from({ length: 6 }, (_, i) => i * step) : Array.from({ length: logTop + 1 }, (_, i) => i).filter(power => logTop <= 7 || power % 2 === 0 || power === logTop).map(power => 10 ** power);
  const y = (count: number) => 232 - (scale === "linear" ? count / (step * 5) : Math.log10(count) / logTop) * 208;
  const pointsFor = (kind: Growth) => Array.from({ length: maximum }, (_, i) => i + 1).filter(value => scale === "linear" || countAt(kind, value) > 0).map(value => `${x(value)},${y(countAt(kind, value))}`).join(" ");
  const tickLabel = (value: number) => value >= 1e6 ? value.toExponential(0) : Number(value.toPrecision(6)).toLocaleString("en-US");
  return (
    <section className="simulator-panel growth-comparison" aria-label="Complexity growth comparison">
      <label>Input size (n): <output>{n}</output>
        <input type="range" min={2} max={maximum} value={n} onChange={event => setN(Number(event.target.value))} />
      </label>
      <div className="growth-comparison-actions" role="group" aria-label="Compare growth patterns">
        <button type="button" aria-pressed={selected === "basic"} onClick={() => setSelected("basic")}>O(1) vs O(n)</button>
        <button type="button" aria-pressed={selected === "all"} onClick={() => setSelected("all")}>All</button>
        {curves.map(curve => <button type="button" key={curve.kind} aria-pressed={selected === curve.kind} onClick={() => setSelected(curve.kind)} style={{ borderBottomColor: curve.color }}>{curve.label}</button>)}
      </div>
      <div className="growth-comparison-actions" role="group" aria-label="Vertical axis scale">
        <button type="button" aria-pressed={scale === "linear"} onClick={() => setScale("linear")}>Linear scale</button>
        <button type="button" aria-pressed={scale === "log"} onClick={() => setScale("log")}>Logarithmic scale</button>
      </div>
      <p>{scale === "linear" ? "Equal vertical distances represent equal amounts of work." : "Equal vertical distances represent equal ratios. Zero counts cannot be plotted on this scale."}</p>
      <small>Vertical axis: example operation counts. Horizontal axis: input size (n).</small>
      <svg viewBox="0 0 568 266" role="img" aria-label={`Representative operation counts by input size, ${scale === "linear" ? "linear" : "logarithmic"} vertical axis`}>
        {ticks.map(value => <g key={value}>
          <line x1={52} x2={544} y1={y(value)} y2={y(value)} stroke="currentColor" opacity={0.18} />
          <text x={45} y={y(value) + 4} textAnchor="end" fontSize="10" fill="currentColor">{tickLabel(value)}</text>
        </g>)}
        {[1,4,8,12,16].map(value => <text key={value} x={x(value)} y={252} fontSize="11" textAnchor="middle" fill="currentColor">{value}</text>)}
        <line x1={x(n)} x2={x(n)} y1={24} y2={232} stroke="currentColor" strokeDasharray="4 4" opacity={0.6} />
        {shown.map(curve => <g key={curve.kind}>
          <polyline fill="none" stroke={curve.color} strokeWidth={2.5} points={pointsFor(curve.kind)} />
          {(scale === "linear" || countAt(curve.kind, n) > 0) && <circle cx={x(n)} cy={y(countAt(curve.kind, n))} r={4} fill={curve.color} stroke="currentColor" strokeWidth={0.5} />}
        </g>)}
      </svg>
      <div className="course-table-scroll">
        <table><thead><tr><th>Growth</th><th>What we count</th><th>At n = {n}</th><th>At n = {n + 1}</th></tr></thead>
          <tbody>{shown.map(curve => <tr key={curve.kind}><th scope="row">{curve.label}</th><td>{curve.description}</td><td>{growthCount(curve.kind,n,1).toLocaleString("en-US")}</td><td>{growthCount(curve.kind,n+1,1).toLocaleString("en-US")}</td></tr>)}</tbody>
        </table>
      </div>
      <small>These are example counts, not measured seconds or exact costs for every algorithm in a class.</small>
    </section>
  );
}
