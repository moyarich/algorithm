import { useEffect, useState } from "react";

export type Growth = "constant" | "alphabet" | "first-three" | "linear" | "half" | "binary" | "tree" | "square" | "five" | "product" | "two-pointers" | "subsets" | "permutations" | "constant-space" | "linear-space" | "square-space" | "branching" | "breadth" | "chart";

export function growthCount(kind: Growth, n: number, m: number): number {
  switch (kind) {
    case "constant": case "constant-space": return 1;
    case "alphabet": return 26;
    case "first-three": return 3;
    case "half": return Math.floor(n / 2);
    case "binary": case "tree": return Math.floor(Math.log2(n)) + 1;
    case "square": case "square-space": return n * n;
    case "five": return 5 * n;
    case "product": return n * m;
    case "two-pointers": return 2 * n;
    case "subsets": case "branching": return 2 ** n;
    case "permutations": return Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
    case "breadth": return 2 ** Math.floor(Math.log2(n + 1) - 1);
    default: return n;
  }
}

export function GrowthSimulator({ kind }: { kind: Growth }) {
  const [n, setN] = useState(8);
  const [m, setM] = useState(4);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(250);
  const total = growthCount(kind, n, m);
  const visible = Math.min(total, 100);
  const unit = kind.includes("space") || kind === "breadth" || kind === "branching" ? "memory units" : "operations";
  useEffect(() => {
    if (!playing || step >= total) return;
    const timer = window.setTimeout(() => {
      setStep(Math.min(total, step + 1));
      if (step + 1 >= total) setPlaying(false);
    }, speed);
    return () => window.clearTimeout(timer);
  }, [playing, step, total, speed]);
  function reset() { setPlaying(false); setStep(0); }
  if (kind === "chart") {
    const curves: Growth[] = ["constant", "binary", "linear", "square", "subsets", "permutations"];
    return <section aria-label="Complexity growth comparison">
      <label>Input size: {n} <input type="range" min={3} max={10} value={n} onChange={e => setN(Number(e.target.value))} /></label>
      <table><thead><tr><th>Growth</th><th>Operations</th></tr></thead><tbody>{curves.map(curve => <tr key={curve}><td>{curve}</td><td>{growthCount(curve, n, m).toLocaleString()}</td></tr>)}</tbody></table>
    </section>;
  }
  return <section aria-label={kind + " growth simulator"} style={{ border: "1px solid var(--mf-line, #888)", borderRadius: 8, padding: 16, marginBlock: 16 }}>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      <label>n = {n} <input type="range" min={3} max={kind === "permutations" || kind === "subsets" || kind === "branching" ? 10 : 100} value={n} onChange={e => { reset(); setN(Number(e.target.value)); }} /></label>
      {kind === "product" && <label>m = {m} <input type="range" min={1} max={100} value={m} onChange={e => { reset(); setM(Number(e.target.value)); }} /></label>}
      <label>Delay <select value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value={100}>0.10s</option><option value={250}>0.25s</option><option value={650}>0.65s</option></select></label>
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBlock: 12 }}>
      <button type="button" onClick={() => { if (step >= total) setStep(0); setPlaying(!playing); }}>{playing ? "Pause" : "Play"}</button>
      <button type="button" onClick={() => { setPlaying(false); setStep(Math.min(total, step + 1)); }}>Step</button>
      <button type="button" onClick={() => { setPlaying(false); setStep(Math.max(0, step - 1)); }}>Back</button>
      <button type="button" onClick={reset}>Reset</button>
    </div>
    <p aria-live="polite">{step.toLocaleString()} / {total.toLocaleString()} {unit}</p>
    <progress aria-label="Simulation progress" value={step} max={total || 1} style={{ width: "100%" }} />
    <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(20px, 1fr))", gap: 4, marginBlock: 12 }}>
      {Array.from({ length: visible }, (_, i) => <span key={i} style={{ height: 20, borderRadius: 3, border: "1px solid currentColor", background: i < Math.floor(step / Math.max(1, total) * visible) ? "var(--mf-accent, #667eea)" : "transparent" }} />)}
    </div>
    {total > visible && <small>Grid represents progress proportionally; the counter shows the full total.</small>}
  </section>;
}
