import { useEffect, useReducer } from "react";
import { playbackReducer, initialPlayback, type PlaybackAction } from "./PlaybackState.js";

export function useTracePlayback(last: number, first = 0, delay = 550) {
  const [state, dispatch] = useReducer(playbackReducer, first, initialPlayback);
  const index = Math.max(first, Math.min(last, state.index));
  const playing = state.playing && index < last;
  const send = (type: PlaybackAction["type"]) => dispatch({ type, first, last });
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => dispatch({ type: "tick", first, last }), delay);
    return () => window.clearTimeout(timer);
  }, [index, playing, first, last, delay]);
  return { index, playing, finished: index >= last, toggle: () => send("toggle"), back: () => send("back"), step: () => send("step"), reset: () => send("reset") };
}
