import { expect, test } from "vitest";
import { edgeGeometry } from "../../../src/components/TracePlayer/DiagramEdgeGeometry.js";

test("directed edges clear the destination circle for the arrow", () => {
  expect(edgeGeometry([0,0],[100,0]).path).toBe("M 18 0 L 79 0");
});
test("undirected edges have symmetric endpoints", () => {
  expect(edgeGeometry([0,0],[100,0],18,false).path).toBe("M 18 0 L 82 0");
});
test("reciprocal edges offset in opposite directions", () => {
  expect(edgeGeometry([0,0],[100,0],18,true,6).path).toBe("M 18 6 L 79 6");
  expect(edgeGeometry([100,0],[0,0],18,true,6).path).toBe("M 82 -6 L 21 -6");
});
test("self-loops have finite curved geometry", () => {
  const result=edgeGeometry([50,60],[50,60]);
  expect(result.path).toContain(" C ");
  expect(result.path).not.toContain("NaN");
  expect(result.label).toEqual([50,13]);
});
