import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { inDomain, safeEvaluate, type Point } from "./graphGeometry.js";

import { graphTransform } from "./graphViewport.js";

export function inspectGraph(values: readonly CompiledGraphValue[], hidden: readonly string[], view: GraphBounds, size: {w:number;h:number}, hover: Point | null) {
  const {w,h} = size;
  const transform = graphTransform(view,size);
  const inspectedX = hover && w ? transform.x(hover.x) : null;
  return  inspectedX === null || !hover || !h ? [] : values.flatMap(value => {
    if (hidden.includes(value.id)) return [];
    const x = value.integerOnly ? Math.round(inspectedX) : inspectedX;
    if (!inDomain(value,x)) return [];
    const y = safeEvaluate(value,x);
    const sx = transform.px(x), sy = transform.py(y);
    const distance = Math.hypot(sx-hover.x,sy-hover.y);
    return Number.isFinite(y) && sx >= 0 && sx <= w && sy >= 0 && sy <= h && distance <= 9 ? [{value,x,y,sx,sy,distance}] : [];
  });
}
