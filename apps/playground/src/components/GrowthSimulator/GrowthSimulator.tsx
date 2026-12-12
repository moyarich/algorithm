import { useState } from "react";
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
  const unit = kind.includes("space") || kind === "breadth" || kind === "branching" ? "memory units" : "operations";
  const reset = playback.reset;
  if (kind === "chart") {
    const curves: Growth[] = ["constant", "binary", "linear", "square", "subsets", "permutations"];
    return <section aria-label="Complexity growth comparison">
      <label>Input size: {n} <input type="range" min={3} max={10} value={n} onChange={e => setN(Number(e.target.value))} /></label>
      <table><thead><tr><th>Growth</th><th>Operations</th></tr></thead><tbody>{curves.map(curve => <tr key={curve}><td>{curve}</td><td>{growthCount(curve, n, m).toLocaleString()}</td></tr>)}</tbody></table>
    </section>;
  }
  return <section aria-label={kind + " growth simulator"} className="simulator-panel">
    <div className="simulator-inputs">
      <label>n = {n} <input type="range" min={3} max={kind === "permutations" || kind === "subsets" || kind === "branching" ? 10 : 100} value={n} onChange={e => { reset(); setN(Number(e.target.value)); }} /></label>
      {kind === "product" && <label>m = {m} <input type="range" min={1} max={100} value={m} onChange={e => { reset(); setM(Number(e.target.value)); }} /></label>}
      <label>Delay <select value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value={100}>0.10s</option><option value={250}>0.25s</option><option value={650}>0.65s</option></select></label>
    </div>
    <PlaybackControls playback={playback} playable={total > 0}/>
    <p aria-live="polite">{step.toLocaleString()} / {total.toLocaleString()} {unit}</p>
    <progress aria-label="Simulation progress" value={step} max={total || 1} className="simulator-progress" />
    <div aria-hidden="true" className="simulator-cell-grid">
      {Array.from({ length: visible }, (_, i) => <span key={i} className="simulator-cell" data-filled={i < Math.floor(step / Math.max(1, total) * visible)} />)}
    </div>
    {total > visible && <small>Grid represents progress proportionally; the counter shows the full total.</small>}
  </section>;
}
