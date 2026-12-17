import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { inDomain, safeEvaluate, type Point } from "./graphGeometry.js";

import type { GraphBoard } from "./jsxGraphEngine.js";
import { nativeGraphTransform } from "./nativeGraphTransform.js";
import { graphTransform } from "./graphViewport.js";

export function inspectGraph(values: readonly CompiledGraphValue[], hidden: readonly string[], view: GraphBounds, size: {w:number;h:number}, hover: Point | null, hitTolerance = 9, board?: GraphBoard | null) {
  const {w,h} = size;
  const transform = board ? nativeGraphTransform(board) : graphTransform(view,size);
  const inspectedX = hover && w ? transform.x(hover.x) : null;
  return  inspectedX === null || !hover || !h ? [] : values.flatMap(value => {
    if (hidden.includes(value.id)) return [];
    const x = value.integerOnly ? Math.round(inspectedX) : inspectedX;
    if (!inDomain(value,x)) return [];
    const y = safeEvaluate(value,x);
    const sx = transform.px(x), sy = transform.py(y);
    const distance = Math.hypot(sx-hover.x,sy-hover.y);
    return Number.isFinite(y) && sx >= 0 && sx <= w && sy >= 0 && sy <= h && distance <= hitTolerance ? [{value,x,y,sx,sy,distance}] : [];
  });
}

/** Choose the nearest visible curve, preferring the sidebar selection at exact ties. */
export function nearestGraphHit(hits: ReturnType<typeof inspectGraph>, focused: string | null) {
  return hits.reduce<(typeof hits)[number] | undefined>((best, hit) =>
    !best || hit.distance < best.distance || (hit.distance === best.distance && hit.value.id === focused) ? hit : best, undefined);
}
