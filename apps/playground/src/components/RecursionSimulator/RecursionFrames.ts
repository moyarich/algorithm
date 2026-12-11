type CallFrame = { stack: string[]; note: string; calls: number };
export function recursionFrames(n: number, mode: "factorial" | "fibonacci" | "count" | "memo"): CallFrame[] {
  if (!Number.isInteger(n) || n < 0 || n > 12) throw new RangeError("Expected integer input between 0 and 12");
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
