import { expect } from "vitest";
import { initialPlayback, playbackReducer } from "../../../src/components/TracePlayer/PlaybackState.js";
import { test, playbackBounds, pythonBounds } from "./fixtures.js";

test("manual stepping stops playback and stays within bounds", ({ initial }) => {
  const playing = playbackReducer(initial, { type: "toggle", ...playbackBounds });
  const stepped = playbackReducer(playing, { type: "step", ...playbackBounds });
  expect(stepped).toEqual({ index: 1, playing: false });
  expect(playbackReducer({ index: 3, playing: false }, { type: "step", ...playbackBounds }).index).toBe(3);
  expect(playbackReducer(initial, { type: "back", ...playbackBounds })).toEqual(initial);
});

test("automatic playback stops at the last frame", ({ initial }) => {
  let state = playbackReducer(initial, { type: "toggle", ...playbackBounds });
  for (let i = 0; i < 3; i++) state = playbackReducer(state, { type: "tick", ...playbackBounds });
  expect(state).toEqual({ index: 3, playing: false });
});

test("play restarts a completed trace", () => {
  expect(playbackReducer({ index: 3, playing: false }, { type: "toggle", ...playbackBounds })).toEqual({ index: 0, playing: true });
});

test("paused playback ignores queued ticks", ({ initial }) => {
  const playing = playbackReducer(initial, { type: "toggle", ...playbackBounds });
  const paused = playbackReducer(playing, { type: "toggle", ...playbackBounds });
  expect(playbackReducer(paused, { type: "tick", ...playbackBounds })).toEqual(initial);
});

test("Python trace starts before its first line and resets there", () => {
  const initial = initialPlayback(-1);
  expect(playbackReducer(initial, { type: "step", ...pythonBounds })).toEqual({ index: 0, playing: false });
  expect(playbackReducer({ index: 2, playing: true }, { type: "reset", ...pythonBounds })).toEqual(initial);
});

test("single frame and empty traces never start timers", ({ initial }) => {
  expect(playbackReducer(initial, { type: "toggle", first: 0, last: 0 })).toEqual(initial);
  expect(playbackReducer(initialPlayback(-1), { type: "toggle", first: -1, last: -1 })).toEqual(initialPlayback(-1));
});
