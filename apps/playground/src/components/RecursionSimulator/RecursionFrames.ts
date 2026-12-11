import { memoFrames } from "../DesignSimulator/MemoDecisions.js";

type CallFrame = { stack: string[]; note: string; calls: number };
export function recursionFrames(n: number, mode: "factorial" | "fibonacci" | "count" | "memo"): CallFrame[] {
  if (!Number.isInteger(n) || n < 0 || n > 12) throw new RangeError("Expected integer input between 0 and 12");
  const frames: CallFrame[] = [];
  const stack: string[] = [];
  let calls = 0;
  const record = (note: string) => frames.push({ stack: [...stack], note, calls });
  if (mode === "fibonacci" || mode === "memo") {
    record("Ready");
    memoFrames({mode:"fibonacci", n, values:[], memo:mode==="memo"}, event => {
      const label = mode + "(" + event.state + ")";
      frames.push({stack:event.stack.map(state=>mode+"("+state+")"),calls:event.calls,note:event.kind==="enter"?"Enter "+label:label+" returns "+event.value});
    });
    return frames;
  }
  function visit(k: number): number {
    const label = mode + "(" + k + ")";
    stack.push(label); calls++; record("Enter " + label);
    let result: number;
    if (mode === "count") result = k <= 1 ? 1 : 1 + visit(k - 1);
    else result = k === 0 ? 1 : k * visit(k - 1);
    stack.pop(); record(label + " returns " + result);
    return result;
  }
  record("Ready"); visit(n); return frames;
}
