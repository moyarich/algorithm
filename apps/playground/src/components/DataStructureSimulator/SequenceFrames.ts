type SequenceFrame = { values: number[]; note: string };
export type SequenceMode = "stack" | "queue" | "deque";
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

