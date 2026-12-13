import { useState } from "react";
import { GrowthComparison } from "./GrowthComparison.js";
import { PlaybackControls } from "../TracePlayer/PlaybackControls.js";
import { useTracePlayback } from "../TracePlayer/useTracePlayback.js";
import { growthCount, type Growth } from "./GrowthCount.js";

export function GrowthSimulator({ kind }: { kind: Growth }) {
  const [n, setN] = useState(8);
  const [m, setM] = useState(4);
  const [speed, setSpeed] = useState(250);
  const total = growthCount(kind, n, m);
  const playback = useTracePlayback(total, 0, speed);
  const { index: step } = playback;
  const visible = Math.min(total, 100);
  const remaining = kind === "binary" ? Math.floor(n / 2 ** step) : 0;
  const unit = kind.includes("space") || kind === "breadth" ? "stored values" : kind === "binary" || kind === "tree" ? "probes" : kind === "subsets" || kind === "branching" ? "selections" : kind === "permutations" ? "orderings" : kind === "square" || kind === "product" ? "pairs" : "operations";
  const reset = playback.reset;
  if (kind === "chart") return <GrowthComparison />;
  return <section aria-label={kind + " growth simulator"} className="simulator-panel">
    <div className="simulator-inputs">
      <label>Input size (n): {n} <input type="range" min={3} max={kind === "permutations" || kind === "subsets" || kind === "branching" ? 10 : 100} value={n} onChange={e => { reset(); setN(Number(e.target.value)); }} /></label>
      {kind === "product" && <label>m = {m} <input type="range" min={1} max={100} value={m} onChange={e => { reset(); setM(Number(e.target.value)); }} /></label>}
      <label>Delay <select value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value={100}>0.10s</option><option value={250}>0.25s</option><option value={650}>0.65s</option></select></label>
    </div>
    <PlaybackControls playback={playback} playable={total > 0}/>
    <p>Predicted total: <strong>{total.toLocaleString("en-US")} {unit}</strong></p>
    <p aria-live="polite">{step.toLocaleString("en-US")} / {total.toLocaleString("en-US")} {unit}</p>
    {kind === "binary" && <div>
      <p>Remaining candidates on a longest search path: <output aria-label="Remaining candidates">{remaining}</output></p>
      <div className="growth-remaining" aria-hidden="true">
        {Array.from({length: n}, (_, i) => <span key={i} data-discarded={i < n - remaining}>{i + 1}</span>)}
      </div>
      <small>Each unsuccessful probe eliminates the middle element and one side. This model keeps the larger remaining half.</small>
    </div>}
    <progress aria-label="Simulation progress" value={step} max={total || 1} className="simulator-progress" />
    <div aria-hidden="true" className="simulator-cell-grid" style={kind === "square" && n <= 10 ? { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` } : undefined}>
      {Array.from({ length: visible }, (_, i) => <span key={i} className="simulator-cell" data-filled={i < Math.floor(step / Math.max(1, total) * visible)} />)}
    </div>
    {total > visible && <small>Grid represents progress proportionally; the counter shows the full total.</small>}
  </section>;
}
