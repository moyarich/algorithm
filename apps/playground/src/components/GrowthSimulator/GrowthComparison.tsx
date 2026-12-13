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
const y = (count: number) => 232 - Math.log10(Math.max(1, count)) / 14 * 208;

export function GrowthComparison() {
  const [n, setN] = useState(8);
  const [selected, setSelected] = useState<Growth | "all">("all");
  const shown = selected === "all" ? curves : curves.filter(curve => curve.kind === selected);
  return (
    <section className="simulator-panel growth-comparison" aria-label="Complexity growth comparison">
      <label>Input size (n): <output>{n}</output>
        <input type="range" min={2} max={maximum} value={n} onChange={event => setN(Number(event.target.value))} />
      </label>
      <div className="growth-comparison-actions" role="group" aria-label="Compare growth patterns">
        <button type="button" aria-pressed={selected === "all"} onClick={() => setSelected("all")}>All</button>
        {curves.map(curve => <button type="button" key={curve.kind} aria-pressed={selected === curve.kind} onClick={() => setSelected(curve.kind)} style={{ borderBottomColor: curve.color }}>{curve.label}</button>)}
      </div>
      <p>Vertical axis is logarithmic: each major step multiplies the count by 100. This keeps very large counts visible.</p>
      <svg viewBox="0 0 568 266" role="img" aria-label="Representative operation counts by input size, logarithmic vertical axis">
        {Array.from({length: 8}, (_, i) => i * 2).map(power => <g key={power}>
          <line x1={52} x2={544} y1={y(10 ** power)} y2={y(10 ** power)} stroke="currentColor" opacity={0.18} />
          <text x={45} y={y(10 ** power) + 4} textAnchor="end" fontSize="10" fill="currentColor">{power === 0 ? "1" : "10^" + power}</text>
        </g>)}
        {[1,4,8,12,16].map(value => <text key={value} x={x(value)} y={252} fontSize="11" textAnchor="middle" fill="currentColor">{value}</text>)}
        <line x1={x(n)} x2={x(n)} y1={24} y2={232} stroke="currentColor" strokeDasharray="4 4" opacity={0.6} />
        {shown.map(curve => <g key={curve.kind}>
          <polyline fill="none" stroke={curve.color} strokeWidth={2.5} points={Array.from({length: maximum}, (_, i) => `${x(i + 1)},${y(growthCount(curve.kind, i + 1, 1))}`).join(" ")} />
          <circle cx={x(n)} cy={y(growthCount(curve.kind, n, 1))} r={4} fill={curve.color} stroke="currentColor" strokeWidth={0.5} />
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
