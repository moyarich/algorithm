import { test as base } from "vitest";
import { initialPlayback, type PlaybackState } from "../../../src/components/TracePlayer/PlaybackState.js";

export const playbackBounds = { first: 0, last: 3 };
export const pythonBounds = { first: -1, last: 2 };
export const test = base.extend<{ initial: PlaybackState }>({
  initial: async ({}, use) => { await use(initialPlayback()); },
});
