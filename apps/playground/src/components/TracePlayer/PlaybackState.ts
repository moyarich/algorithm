export type PlaybackState = { index: number; playing: boolean };
export type PlaybackAction = { type: "toggle" | "back" | "step" | "reset" | "tick"; first: number; last: number };

export function initialPlayback(first = 0): PlaybackState {
  return { index: first, playing: false };
}

export function playbackReducer(state: PlaybackState, { type, first, last }: PlaybackAction): PlaybackState {
  const index = Math.max(first, Math.min(last, state.index));
  if (type === "reset" || last <= first) return initialPlayback(first);
  if (type === "toggle") return state.playing
    ? { index, playing: false }
    : { index: index >= last ? first : index, playing: true };
  if (type === "back") return { index: Math.max(first, index - 1), playing: false };
  if (type === "tick" && !state.playing) return state;
  const next = Math.min(last, index + 1);
  return { index: next, playing: type === "tick" && next < last };
}
