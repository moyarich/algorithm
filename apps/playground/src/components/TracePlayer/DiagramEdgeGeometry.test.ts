import { describe, expect, it } from "vitest";
import { edgeGeometry } from "./DiagramEdgeGeometry.js";

describe("edgeGeometry", () => {
  it("clips an undirected edge to both node boundaries", () => {
    expect(edgeGeometry([0, 0], [100, 0], 18, false)).toEqual({
      path: "M 18 0 L 82 0",
      label: [50, 12],
    });
  });

  it("reserves space for a directed arrow", () => {
    expect(edgeGeometry([0, 0], [100, 0]).path).toBe("M 18 0 L 79 0");
  });

  it("clips offset edges to the circular boundary", () => {
    const geometry = edgeGeometry([0, 0], [100, 0], 10, false, 6);
    expect(geometry.path).toBe("M 8 6 L 92 6");
    expect(edgeGeometry([100, 0], [0, 0], 10, false, 6).path)
      .toBe("M 92 -6 L 8 -6");
  });

  it("suppresses reversed segments when boundaries overlap", () => {
    expect(edgeGeometry([0, 0], [20, 0]).path).toBe("");
  });

  it("keeps self-loop geometry finite and scales with radius", () => {
    const small = edgeGeometry([10, 20], [10, 20], 10);
    const large = edgeGeometry([10, 20], [10, 20], 20);
    expect(small.path).toContain(" C ");
    expect(small.path).not.toMatch(/NaN|Infinity/);
    expect(large.label[1]).toBeLessThan(small.label[1]);
  });

  it("does not draw a loop for distinct nodes at the same position", () => {
    expect(edgeGeometry([10, 20], [10, 20], 18, true, 0, false))
      .toEqual({ path: "", label: [10, 20] });
  });

  it("clamps offsets outside the node radius", () => {
    expect(edgeGeometry([0, 0], [100, 0], 10, false, 100).path)
      .toBe("M 0 10 L 100 10");
  });
});
