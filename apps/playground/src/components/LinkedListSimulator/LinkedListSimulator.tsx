import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { listFrames } from "./ListFrames.js";

export function LinkedListSimulator({ mode = "traverse" }: { mode?: "traverse" | "reverse" | "insert" | "delete" | "middle" }) {
  const [size, setSize] = useState(5);
  return <div><label>Nodes: {size} <input type="range" min={1} max={8} value={size} onChange={e => setSize(Number(e.target.value))} /></label>
    <TracePlayer key={mode + size} frames={listFrames(Array.from({ length: size }, (_, i) => i + 1), mode)} render={frame => <>
      <p role="status">{frame.note}</p>
      <div aria-label="Linked list" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        <span>head →</span>{frame.nodes.map((value, i) => <span key={value} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><code style={{ border: "1px solid currentColor", padding: 8, background: i === frame.active ? "var(--mf-soft, #ddd)" : undefined }}>{value}</code> → </span>)}<span>None</span>
      </div>
    </>} />
  </div>;
}
