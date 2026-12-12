import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { recursionFrames } from "./RecursionFrames.js";

export function RecursionSimulator({ mode = "factorial" }: { mode?: "factorial" | "fibonacci" | "count" | "memo" }) {
  const [n, setN] = useState(4);
  return <div><label>Input: {n} <input type="range" min={1} max={7} value={n} onChange={e => setN(Number(e.target.value))} /></label>
    <TracePlayer key={mode + n} frames={recursionFrames(n, mode)} render={frame => <>
      <p role="status">{frame.note} · {frame.calls} calls</p>
      <div aria-label="Call stack" style={{ display: "flex", flexDirection: "column-reverse", gap: 4, maxWidth: 300 }}>
        {frame.stack.map((call, i) => <code key={i} style={{ border: "1px solid currentColor", padding: 8 }}>{call}</code>)}
      </div>
    </>} />
  </div>;
}

