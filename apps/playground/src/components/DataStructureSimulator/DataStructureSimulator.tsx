import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type SequenceFrame = { values: number[]; note: string };
type SequenceMode = "stack" | "queue" | "deque";
export function sequenceFrames(mode: SequenceMode): SequenceFrame[] {
  const values: number[] = [];
  const frames: SequenceFrame[] = [];
  const add = (note: string) => frames.push({ values: [...values], note });
  add("Empty " + mode);
  for (const value of [4, 7, 2]) {
    values.push(value);
    add((mode === "stack" ? "Push " : "Enqueue ") + value);
  }
  if (mode === "deque") {
    values.unshift(9); add("Add 9 at front");
    add("Remove back: " + values.pop());
  }
  add("Peek: " + values[mode === "stack" ? values.length - 1 : 0]);
  while (values.length) {
    const value = mode === "stack" ? values.pop() : values.shift();
    add((mode === "stack" ? "Pop " : "Dequeue ") + value);
  }
  add("Empty: no element to remove");
  return frames;
}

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

type HeapMode = "push" | "pop" | "build";
type HeapFrame = { values: number[]; active: number[]; note: string };
export function heapFrames(mode: HeapMode, maximum: boolean, input: number): HeapFrame[] {
  const values = maximum ? [9, 7, 8, 2, 4, 5] : [2, 4, 5, 9, 7, 8];
  const frames: HeapFrame[] = [];
  const preferred = (a: number, b: number) => maximum ? a > b : a < b;
  const add = (note: string, active: number[] = []) => frames.push({ values: [...values], active, note });
  function swap(a: number, b: number) {
    [values[a], values[b]] = [values[b], values[a]];
    add("Swap indices " + a + " and " + b, [a, b]);
  }
  function down(start: number) {
    let i = start;
    for (;;) {
      let best = i;
      for (const j of [2 * i + 1, 2 * i + 2]) {
        if (j < values.length && preferred(values[j], values[best])) best = j;
      }
      if (best === i) break;
      swap(i, best); i = best;
    }
  }
  if (mode === "build") {
    values.splice(0, values.length, 7, 2, 9, 4, 8, 5, input);
    add("Unordered array");
    for (let i = Math.floor(values.length / 2) - 1; i >= 0; i--) down(i);
  } else {
    add("Initial heap");
    if (mode === "push") {
      values.push(input);
      let i = values.length - 1;
      add("Append " + input, [i]);
      while (i > 0) {
        const parent = Math.floor((i - 1) / 2);
        if (!preferred(values[i], values[parent])) break;
        swap(i, parent); i = parent;
      }
    } else {
      const root = values[0];
      values[0] = values.pop()!;
      add("Remove " + root + "; move last element to root", [0]);
      down(0);
    }
  }
  add("Heap property restored");
  return frames;
}

export function HeapSimulator({ mode }: { mode: HeapMode }) {
  const [maximum, setMaximum] = useState(false);
  const [input, setInput] = useState(1);
  return <div>
    <label>Heap <select value={maximum ? "max" : "min"} onChange={e => setMaximum(e.target.value === "max")}><option value="min">Min heap</option><option value="max">Max heap</option></select></label>
    {mode !== "pop" && <label> Value <input type="number" min={-99} max={99} value={input} onChange={e => setInput(Math.max(-99, Math.min(99, Number(e.target.value))))} /></label>}
    <TracePlayer key={mode + maximum + input} frames={heapFrames(mode, maximum, input)} render={frame => <>
      <p role="status">{frame.note}</p>
      <svg viewBox="0 0 360 170" role="img" aria-label="Binary heap tree" style={{ width: "100%", maxWidth: 480 }}>
        {frame.values.map((_, i) => {
          if (!i) return null;
          const [x, y] = position(i); const [px, py] = position(Math.floor((i - 1) / 2));
          return <line key={i} x1={px} y1={py} x2={x} y2={y} stroke="currentColor" />;
        })}
        {frame.values.map((value, i) => {
          const [x, y] = position(i);
          return <g key={i}><circle cx={x} cy={y} r={17} fill={frame.active.includes(i) ? "var(--mf-accent, #667eea)" : "var(--mf-bg, white)"} stroke="currentColor" /><text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill="currentColor" fontSize={12}>{value}</text></g>;
        })}
      </svg>
      <div aria-label="Heap array" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{frame.values.map((value, i) => <code key={i} style={{ border: "1px solid currentColor", padding: 8 }}>{i}: {value}</code>)}</div>
    </>} />
  </div>;
}

function position(index: number): [number, number] {
  const depth = Math.floor(Math.log2(index + 1));
  const offset = index - (2 ** depth - 1);
  return [(offset + 0.5) * 360 / 2 ** depth, 25 + depth * 60];
}
