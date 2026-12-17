import { describe, expect, it } from "vitest";
import { compileGraphValue } from "../src/components/FunctionGraph/compileGraphValue.js";
import { clipSegment, inDomain, sampleCurve } from "../src/components/FunctionGraph/graphGeometry.js";
import { clampSidebar, tickStep, zoomBounds, graphTransform } from "../src/components/FunctionGraph/graphViewport.js";
import { inspectGraph, nearestGraphHit } from "../src/components/FunctionGraph/inspectGraph.js";
import type { GraphBounds } from "../src/components/FunctionGraph/graphTypes.js";

const curve = compileGraphValue({ id: "linear", label: "Linear", expression: "x", color: "#123456", domain: [1, 5], openEnd: true });
const view: GraphBounds = [0, 10, 10, 0];

describe("graph utilities", () => {
  it("compiles expressions and domain predicates", () => {
    const value = compileGraphValue({ id: "square", label: "Square", expression: "y = x^2 {x >= 1}", color: "#123456" });
    expect(value.evaluate(3)).toBe(9);
    expect(value.evaluate(0)).toBeNaN();
    expect(value.equation).toContain("y =");
  });

  it("honors open and closed domain boundaries", () => {
    expect(inDomain(curve, 1)).toBe(true);
    expect(inDomain(curve, 5)).toBe(false);
    expect(inDomain(curve, 0)).toBe(false);
  });

  it("clips segments without changing their slopes", () => {
    expect(clipSegment({x:-5,y:0},{x:15,y:10},10,10)).toEqual([{x:0,y:2.5},{x:10,y:7.5}]);
    expect(clipSegment({x:-5,y:0},{x:-1,y:10},10,10)).toBeNull();
  });

  it("samples a linear curve within the viewport", () => {
    const segments = sampleCurve(curve, 1, 5, x=>10*x, y=>100-10*y, 100, 100);
    expect(segments.length).toBeGreaterThan(0);
    expect(segments[0][0]).toEqual({x:10,y:90});
    expect(segments.at(-1)?.[1]).toEqual({x:50,y:50});
  });

  it("keeps the zoom anchor stationary and supports axis selection", () => {
    expect(zoomBounds(view,.5,"both",0,0)).toEqual([0,10,5,5]);
    expect(zoomBounds(view,.5,"x")).toEqual([2.5,10,7.5,0]);
    expect(zoomBounds(view,.5,"y")).toEqual([0,7.5,10,2.5]);
  });

  it("clamps sidebar dimensions and selects readable ticks", () => {
    expect(clampSidebar(0)).toBe(15);
    expect(clampSidebar(100)).toBe(60);
    expect(clampSidebar(NaN)).toBe(30);
    expect(tickStep(10,650)).toBe(1);
  });

  it("inspects coincident curves and ignores hidden curves", () => {
    const second = {...curve,id:"second"};
    const point = {x:30,y:70};
    expect(inspectGraph([curve,second],[],view,{w:100,h:100},point).map(hit=>hit.value.id)).toEqual(["linear","second"]);
    expect(inspectGraph([curve,second],["linear"],view,{w:100,h:100},point).map(hit=>hit.value.id)).toEqual(["second"]);
  });
});

it("round-trips graph and screen coordinates", () => {
  const transform = graphTransform(view, {w:200,h:100});
  expect(transform.x(transform.px(3))).toBe(3);
  expect(transform.y(transform.py(7))).toBe(7);
});

it("chooses the closest curve rather than every nearby curve", () => {
  const upper = {...curve,id:"upper",evaluate:(x:number)=>x+.5};
  const hits = inspectGraph([curve,upper],[],view,{w:100,h:100},{x:30,y:69});
  expect(nearestGraphHit(hits,null)?.value.id).toBe("linear");
  expect(nearestGraphHit(hits,null)?.sy).toBe(70);
  expect(nearestGraphHit([],null)).toBeUndefined();
});
