import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";
import { BinaryHeap } from "./BinaryHeap.js";
import { HeapTree, HeapArray } from "./HeapViews.js";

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
  const initial = mode==="build"?[7,2,9,4,8,5,input]:maximum?[9,7,8,2,4,5]:[2,4,5,9,7,8];
  const frames:HeapFrame[]=[];
  const heap=new BinaryHeap<number>((a,b)=>maximum?b-a:a-b,initial,event=>{
    const note=event.kind==="initialize"?(mode==="build"?"Unordered array":"Initial heap"):event.kind==="append"?"Append "+event.value:event.kind==="swap"?"Swap indices "+event.active.join(" and "):"Remove "+event.value+"; repair root";
    frames.push({values:event.values,active:event.active,note});
  });
  if(mode==="push")heap.push(input);
  if(mode==="pop")heap.pop();
  frames.push({values:heap.snapshot(),active:[],note:"Heap property restored"});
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
      <HeapTree values={frame.values} active={frame.active} indexed label="Binary heap tree"/>
      <HeapArray values={frame.values} active={frame.active}/>
    </>} />
  </div>;
}

