import type { useTracePlayback } from "./useTracePlayback.js";
import "./simulator.css";

type PlaybackControlsProps = {
  playback: ReturnType<typeof useTracePlayback>;
  first?: number;
  playable?: boolean;
  playLabel?: string;
  onReset?: () => void;
};

export function PlaybackControls({ playback, first = 0, playable = true, playLabel = "Play", onReset }: PlaybackControlsProps) {
  const { index, playing, finished, toggle, back, step, reset } = playback;
  return <div className="simulator-actions" role="group" aria-label="Playback controls">
    <button type="button" aria-pressed={playing} disabled={!playable} onClick={toggle}>{playing ? "Pause" : playLabel}</button>
    <button type="button" disabled={index <= first} onClick={back}>Back</button>
    <button type="button" disabled={finished || !playable} onClick={step}>Step</button>
    <button type="button" disabled={index <= first && !playing} onClick={onReset ?? reset}>Reset</button>
  </div>;
}
