import { expect, test } from "vitest";
import { edgeGeometry } from "../../../src/components/TracePlayer/DiagramEdgeGeometry.js";

test("directed edges clear the destination circle for the arrow", () => {
  expect(edgeGeometry([0, 0], [100, 0]).path).toBe("M 18 0 L 79 0");
});

test("undirected edges have symmetric endpoints", () => {
  expect(edgeGeometry([0, 0], [100, 0], 18, false)).toEqual({
    path: "M 18 0 L 82 0",
    label: [50, 12],
  });
});

test("reciprocal edges offset in opposite directions and clear node boundaries", () => {
  for (const [start, end, sign] of [[0, 100, 1], [100, 0, -1]]) {
    const result = edgeGeometry([start, 0], [end, 0], 18, true, 6);
    const [, sx, sy, , ex, ey] = result.path.split(" ").map(Number);
    expect(sy).toBe(sign * 6);
    expect(ey).toBe(sign * 6);
    expect(Math.hypot(sx - start, sy)).toBeCloseTo(18);
    expect(Math.hypot(ex - end, ey)).toBeCloseTo(21);
    expect((ex - sx) * sign).toBeGreaterThan(0);
  }
});

test("self-loops have finite curved geometry and scale with radius", () => {
  const result = edgeGeometry([50, 60], [50, 60]);
  expect(result.path).toContain(" C ");
  expect(result.path).not.toMatch(/NaN|Infinity/);
  expect(result.label[0]).toBe(50);
  expect(result.label[1]).toBeCloseTo(13.2);
  expect(edgeGeometry([50, 60], [50, 60], 36).label[1]).toBeLessThan(result.label[1]);
});

test("offset undirected edges clip to the circular boundary", () => {
  expect(edgeGeometry([0, 0], [100, 0], 10, false, 6).path).toBe("M 8 6 L 92 6");
  expect(edgeGeometry([100, 0], [0, 0], 10, false, 6).path).toBe("M 92 -6 L 8 -6");
});

test("suppresses reversed segments when boundaries overlap", () => {
  expect(edgeGeometry([0, 0], [20, 0]).path).toBe("");
});

test("distinct coincident nodes do not produce self-loops", () => {
  expect(edgeGeometry([10, 20], [10, 20], 18, true, 0, false))
    .toEqual({ path: "", label: [10, 20] });
});

test("clamps offsets outside the node radius", () => {
  expect(edgeGeometry([0, 0], [100, 0], 10, false, 100).path).toBe("M 0 10 L 100 10");
});
