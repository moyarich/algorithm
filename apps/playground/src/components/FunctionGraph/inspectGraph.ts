import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { inDomain, safeEvaluate, type Point } from "./graphGeometry.js";

export function inspectGraph(values: readonly CompiledGraphValue[], hidden: readonly string[], view: GraphBounds, size: {w:number;h:number}, hover: Point | null) {
  const [l,t,r,b] = view;
  const {w,h} = size;
  const inspectedX = hover && w ? l + hover.x*(r-l)/w : null;
  return  inspectedX === null || !hover || !h ? [] : values.flatMap(value => {
    if (hidden.includes(value.id)) return [];
    const x = value.integerOnly ? Math.round(inspectedX) : inspectedX;
    if (!inDomain(value,x)) return [];
    const y = safeEvaluate(value,x);
    const sx = (x-l)*w/(r-l), sy = (t-y)*h/(t-b);
    return Number.isFinite(y) && Math.hypot(sx-hover.x,sy-hover.y) <= 12 ? [{value,x,y}] : [];
  });
}
