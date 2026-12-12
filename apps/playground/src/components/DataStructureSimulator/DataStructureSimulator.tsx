import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { HeapTree, HeapArray } from "./HeapViews.js";

import { sequenceFrames, type SequenceMode } from "./SequenceFrames.js";
import { heapFrames, type HeapMode } from "./HeapFrames.js";

export function SequenceSimulator({ mode }: { mode: SequenceMode }) {
  return <TracePlayer key={mode} frames={sequenceFrames(mode)} render={frame => <>
    <p role="status">{frame.note}</p>
    <div style={{ display: "flex", flexDirection: mode === "stack" ? "column-reverse" : "row", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {mode !== "stack" && <span>Front</span>}
      {frame.values.map((value, i) => <code key={i} style={{ border: "1px solid currentColor", padding: 12 }}>{value}</code>)}
      <span>{mode === "stack" ? "Top" : "Rear"}</span>
    </div>
  </>} />;
}

export function HeapSimulator({ mode }: { mode: HeapMode }) {
  const [maximum, setMaximum] = useState(false);
  const [input, setInput] = useState(1);
  return <div>
    <label>Heap <select value={maximum ? "max" : "min"} onChange={e => setMaximum(e.target.value === "max")}><option value="min">Min heap</option><option value="max">Max heap</option></select></label>
    {mode !== "pop" && <label> Value <input type="number" min={-99} max={99} value={input} onChange={e => setInput(Math.max(-99, Math.min(99, Number(e.target.value))))} /></label>}
    <TracePlayer key={mode + maximum + input} frames={heapFrames(mode, maximum, input)} render={frame => <>
      <p role="status">{frame.note}</p>
      <HeapTree values={frame.values} active={frame.active} indexed label="Binary heap tree"/>
      <HeapArray values={frame.values} active={frame.active}/>
    </>} />
  </div>;
}

