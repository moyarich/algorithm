import { useEffect, useState, type ReactNode } from "react";

export function TracePlayer<T>({ frames, render }: { frames: readonly T[]; render: (frame: T) => ReactNode }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = Math.max(0, frames.length - 1);
  useEffect(() => {
    if (!playing || index >= last) return;
    const timer = window.setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 === last) setPlaying(false);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [index, last, playing]);
  const frame = frames[index];
  return <section style={{ border: "1px solid var(--mf-line, #888)", borderRadius: 8, padding: 16, marginBlock: 16 }}>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      <button type="button" onClick={() => { if (index === last) setIndex(0); setPlaying(!playing); }}>{playing ? "Pause" : "Play"}</button>
      <button type="button" disabled={index === 0} onClick={() => { setPlaying(false); setIndex(index - 1); }}>Back</button>
      <button type="button" disabled={index === last} onClick={() => { setPlaying(false); setIndex(index + 1); }}>Step</button>
      <button type="button" onClick={() => { setPlaying(false); setIndex(0); }}>Reset</button>
    </div>
    <p>Step {index + 1} of {frames.length}</p>
    {frame !== undefined && render(frame)}
  </section>;
}

type CallFrame = { stack: string[]; note: string; calls: number };
export function recursionFrames(n: number, mode: "factorial" | "fibonacci" | "count" | "memo"): CallFrame[] {
  const frames: CallFrame[] = [];
  const stack: string[] = [];
  const memo = new Map<number, number>();
  let calls = 0;
  const record = (note: string) => frames.push({ stack: [...stack], note, calls });
  function visit(k: number): number {
    const label = mode + "(" + k + ")";
    stack.push(label); calls++; record("Enter " + label);
    let result: number;
    if (mode === "memo" && memo.has(k)) result = memo.get(k)!;
    else if (mode === "fibonacci" || mode === "memo") result = k < 2 ? k : visit(k - 1) + visit(k - 2);
    else if (mode === "count") result = k <= 1 ? 1 : 1 + visit(k - 1);
    else result = k === 0 ? 1 : k * visit(k - 1);
    if (mode === "memo") memo.set(k, result);
    stack.pop(); record(label + " returns " + result);
    return result;
  }
  record("Ready"); visit(n); return frames;
}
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

type ListFrame = { nodes: number[]; active: number; note: string };
export function listFrames(values: number[], mode: "traverse" | "reverse" | "insert" | "delete" | "middle"): ListFrame[] {
  const frames: ListFrame[] = [{ nodes: [...values], active: -1, note: "Start at head" }];
  const add = (nodes: number[], active: number, note: string) => frames.push({ nodes: [...nodes], active, note });
  if (mode === "reverse") {
    const reversed: number[] = [];
    const remaining = [...values];
    while (remaining.length) {
      reversed.unshift(remaining.shift()!);
      add([...reversed, ...remaining], reversed.length - 1, "Reversed prefix: " + reversed.join(" → ") + " · remaining: " + (remaining.join(" → ") || "None"));
    }
  } else if (mode === "insert") {
    add(values, 0, "Save the old head");
    add([9, ...values], 0, "Link new node to old head and update head");
  } else if (mode === "delete") {
    add(values, 0, "Save head.next");
    add(values.slice(1), 0, "Update head to its successor");
  } else {
    for (let i = 0; i < values.length; i++) {
      if (mode === "middle" && i * 2 >= values.length) break;
      add(values, i, mode === "middle" ? "Slow index " + i + ", fast index " + (i * 2) : "Visit node " + values[i]);
    }
    if (mode === "middle") add(values, Math.floor(values.length / 2), "Middle node");
    else add(values, -1, "Reached None");
  }
  return frames;
}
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
