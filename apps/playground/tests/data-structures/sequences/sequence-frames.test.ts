import { expect, test } from "vitest";
import { sequenceFrames } from "../../../src/components/DataStructureSimulator/SequenceFrames.js";
import { sequenceCases } from "./fixtures.js";
test.each(sequenceCases)("$mode preserves removal order",({mode,removals,peek})=>{
  const frames=sequenceFrames(mode);
  expect(frames.filter(f=>/^(Pop |Dequeue |Remove back:)/.test(f.note)).map(f=>f.note)).toEqual(removals);
  expect(frames.some(f=>f.note===peek)).toBe(true);
  expect(frames[0].values).toEqual([]);
  expect(frames.at(-1)?.values).toEqual([]);
});
