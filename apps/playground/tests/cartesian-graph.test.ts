import { collectGraphMarkers } from "../src/components/CartesianGraph/graphMarkers.js";
import { describe, expect, it } from "vitest";
import { compileGraphValue } from "../src/components/CartesianGraph/compileGraphValue.js";
import { clipSegment, inDomain, sampleCurve, graphEndpoints } from "../src/components/CartesianGraph/graphGeometry.js";
import { clampSidebar, tickStep, zoomBounds, graphTransform } from "../src/components/CartesianGraph/graphViewport.js";
import { inspectGraph, nearestGraphHit } from "../src/components/CartesianGraph/inspectGraph.js";
import type { GraphBounds } from "../src/components/CartesianGraph/graphTypes.js";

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

it("renders finite endpoints of strict and inclusive inline restrictions", () => {
  const value = compileGraphValue({id:"interval",label:"Interval",color:"#2563eb",expression:"y = x^2 {1 < x <= 3}"});
  expect(value.evaluate(1)).toBeNaN();
  expect(graphEndpoints(value)).toEqual([{x:1,y:1,open:true},{x:3,y:9,open:false}]);
});

it("keeps a finite upper endpoint without inventing a lower endpoint", () => {
  const value = compileGraphValue({id:"upper",label:"Upper",color:"#2563eb",expression:"y = x {x < 2}"});
  expect(graphEndpoints(value)).toEqual([{x:2,y:2,open:true}]);
});

it("uses callback evaluations for explicit open endpoints", () => {
  const value = compileGraphValue({id:"callback",label:"Callback",color:"#2563eb",evaluate:x=>x*2,domain:[1,4],openEnd:true});
  expect(graphEndpoints(value)).toEqual([{x:1,y:2,open:false},{x:4,y:8,open:true}]);
});

describe("graph markers", () => {
  it("groups coincident endpoints without shifting coordinates", () => {
    const first = compileGraphValue({id:"a",label:"A",color:"#2563eb",expression:"x",domain:[1]});
    const second = compileGraphValue({id:"b",label:"B",color:"#16a34a",expression:"x^2",domain:[1]});
    const groups = collectGraphMarkers([first,second],[0,10,10,0],true);
    expect(groups).toHaveLength(1);
    expect(groups[0].map(({x,y,value})=>({x,y,id:value.id}))).toEqual([{x:1,y:1,id:"a"},{x:1,y:1,id:"b"}]);
  });

  it("collects included integer points even when endpoint markers are disabled", () => {
    const discrete = compileGraphValue({id:"d",label:"Discrete",color:"#ba487f",evaluate:x=>x*x,domain:[1,3],integerOnly:true});
    const groups = collectGraphMarkers([discrete],[0,10,4,0],false);
    expect(groups.flat().map(({x,y,open})=>({x,y,open}))).toEqual([{x:1,y:1,open:false},{x:2,y:4,open:false},{x:3,y:9,open:false}]);
  });

  it("does not merge distinct nearby coordinates", () => {
    const first = compileGraphValue({id:"a",label:"A",color:"#2563eb",expression:"x",domain:[1]});
    const second = compileGraphValue({id:"b",label:"B",color:"#16a34a",expression:"x + 0.001",domain:[1]});
    expect(collectGraphMarkers([first,second],[0,10,10,0],true)).toHaveLength(2);
  });
});

it("plots the factorial gamma extension continuously without standalone integer markers", () => {
  const factorial = compileGraphValue({id:"permutations",label:"Factorial",color:"#c74383",expression:"gamma(x + 1)",domain:[1]});
  expect(factorial.evaluate(3)).toBeCloseTo(6);
  expect(factorial.evaluate(4)).toBeCloseTo(24);
  expect(factorial.evaluate(2.5)).toBeCloseTo(3.3233509704);
  expect(collectGraphMarkers([factorial],[0,30,5,0],true).flat().map(({x,kind})=>({x,kind}))).toEqual([{x:1,kind:"endpoint"}]);
});
