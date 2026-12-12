import type { ReactNode } from "react";
import { PlaybackControls } from "./PlaybackControls.js";
import { useTracePlayback } from "./useTracePlayback.js";

export function TracePlayer<T>({ frames, render }: { frames: readonly T[]; render: (frame: T) => ReactNode }) {
  const last = Math.max(0, frames.length - 1);
  const playback = useTracePlayback(last);
  const { index } = playback;
  const frame = frames[index];
  return <section className="simulator-panel" aria-label="Algorithm trace">
    <PlaybackControls playback={playback} playable={frames.length > 1}/>
    <p aria-live="polite">Step {frames.length ? index + 1 : 0} of {frames.length}</p>
    {frame !== undefined && render(frame)}
  </section>;
}

