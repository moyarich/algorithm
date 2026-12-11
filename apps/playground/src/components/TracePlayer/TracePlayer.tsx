import type { ReactNode } from "react";
import { useTracePlayback } from "./useTracePlayback.js";

export function TracePlayer<T>({ frames, render }: { frames: readonly T[]; render: (frame: T) => ReactNode }) {
  const last = Math.max(0, frames.length - 1);
  const playback = useTracePlayback(last);
  const { index, playing } = playback;
  const frame = frames[index];
  return <section style={{ border: "1px solid var(--mf-line, #888)", borderRadius: 8, padding: 16, marginBlock: 16 }}>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      <button type="button" aria-pressed={playing} disabled={frames.length < 2} onClick={playback.toggle}>{playing ? "Pause" : "Play"}</button>
      <button type="button" disabled={index === 0} onClick={playback.back}>Back</button>
      <button type="button" disabled={index === last} onClick={playback.step}>Step</button>
      <button type="button" onClick={playback.reset}>Reset</button>
    </div>
    <p>Step {frames.length ? index + 1 : 0} of {frames.length}</p>
    {frame !== undefined && render(frame)}
  </section>;
}

