import type { CompiledGraphValue } from "./graphTypes.js";

export type Point = { x: number; y: number };

export function inDomain(value: CompiledGraphValue, x: number) {
  const [min, max] = value.domain ?? [-Infinity, Infinity];
  return (value.openStart ? x > min : x >= min) &&
    (value.openEnd ? x < (max ?? Infinity) : x <= (max ?? Infinity));
}

export function safeEvaluate(value: CompiledGraphValue, x: number) {
  try { return value.evaluate(x); } catch { return NaN; }
}

/** Clip a line segment against the viewport, retaining the original slope. */
export function clipSegment(a: Point, b: Point, w: number, h: number): [Point, Point] | null {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (![a.x, a.y, b.x, b.y, dx, dy].every(Number.isFinite)) return null;
  let lo = 0, hi = 1;
  for (const [p,q] of [[-dx,a.x],[dx,w-a.x],[-dy,a.y],[dy,h-a.y]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const ratio = q / p;
    if (p < 0) lo = Math.max(lo, ratio); else hi = Math.min(hi, ratio);
    if (lo > hi) return null;
  }
  return [{x:a.x+lo*dx,y:a.y+lo*dy},{x:a.x+hi*dx,y:a.y+hi*dy}];
}

/** Refine intervals whose midpoint deviates from their screen-space chord. */
export function sampleCurve(value: CompiledGraphValue, min: number, max: number, px: (x:number)=>number, py: (y:number)=>number, w:number,h:number) {
  const segments: [Point,Point][] = [];
  const endpoints = graphEndpoints(value);
  const evaluate = (x:number):Point => ({x:px(x),y:py(endpoints.find(point => point.x === x)?.y ?? safeEvaluate(value,x))});
  function visit(x0:number,x1:number,a:Point,b:Point,depth:number) {
    const xm = (x0+x1)/2, m = evaluate(xm);
    const finite = [a.y,m.y,b.y].every(Number.isFinite);
    if (!finite && [a.y,m.y,b.y].every(y=>!Number.isFinite(y))) return;
    const error = Math.abs(m.y-(a.y+b.y)/2);
    const suspicious = !finite || error > .75;
    if (suspicious && depth < 9 && xm > x0 && xm < x1) {
      visit(x0,xm,a,m,depth+1);visit(xm,x1,m,b,depth+1);return;
    }
    if (!finite || (suspicious && Math.abs(a.y-b.y)>h*2)) return;
    const clipped = clipSegment(a,b,w,h);
    if (clipped) segments.push(clipped);
  }
  const steps = Math.max(1,Math.min(2048,Math.ceil(Math.abs(px(max)-px(min))/6)));
  let x0=min,a=evaluate(min);
  for(let i=1;i<=steps;i++){
    const x1=i===steps ? max : min+(max-min)*i/steps,b=evaluate(x1);
    visit(x0,x1,a,b,0);x0=x1;a=b;
  }
  return segments;
}

/** Evaluate a finite endpoint, even when it is excluded by a strict inequality. */
export function graphEndpoints(value: CompiledGraphValue) {
  if (!value.domain || value.integerOnly) return [];
  const [min,max] = value.domain;
  return ([[min,!!value.openStart],[max,!!value.openEnd]] as const).flatMap(([x,open]) => {
    if (x === undefined || !Number.isFinite(x)) return [];
    let y: number;
    try { y = open ? (value.evaluateEndpoint ?? value.evaluate)(x) : value.evaluate(x); } catch { return []; }
    return Number.isFinite(y) ? [{x,y,open}] : [];
  });
}
