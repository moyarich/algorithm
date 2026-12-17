import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { inDomain, safeEvaluate, type Point } from "./graphGeometry.js";

import type { GraphBoard, GraphEngine } from "./jsxGraphEngine.js";
import { nativeGraphTransform } from "./nativeGraphTransform.js";
import { graphTransform } from "./graphViewport.js";

export function inspectGraph(values: readonly CompiledGraphValue[], hidden: readonly string[], view: GraphBounds, size: {w:number;h:number}, hover: Point | null, hitTolerance = 9, board?: GraphBoard | null, curves?: GraphEngine["curves"], markers?: GraphEngine["markers"]) {
  const {w,h} = size;
  const transform = board ? nativeGraphTransform(board) : graphTransform(view,size);
  const inspectedX = hover && w ? transform.x(hover.x) : null;
  return  inspectedX === null || !hover || !h ? [] : values.flatMap(value => {
    if (hidden.includes(value.id)) return [];
    if (value.integerOnly && markers) {
      return [...markers.values()].flatMap(({point,markers: members}) => {
        const marker = members.find(item => item.value.id === value.id);
        if (!marker || !(point as unknown as {hasPoint:(x:number,y:number)=>boolean}).hasPoint(hover.x,hover.y)) return [];
        const x = marker.x, y = marker.y, sx = transform.px(x), sy = transform.py(y);
        return [{value,x,y,sx,sy,distance:Math.hypot(sx-hover.x,sy-hover.y)}];
      });
    }
    const native = curves?.get(value.id)?.element;
    // Native curves own hit testing. The remaining calculation selects an exact
    // mathematical coordinate for the educational tooltip, not a rendered sample.
    if (!value.integerOnly && curves && (!native || !native.hasPoint(hover.x,hover.y))) return [];
    const x = value.integerOnly ? Math.round(inspectedX) : inspectedX;
    if (!inDomain(value,x)) return [];
    const y = safeEvaluate(value,x);
    const sx = transform.px(x), sy = transform.py(y);
    const distance = Math.hypot(sx-hover.x,sy-hover.y);
    return Number.isFinite(y) && sx >= 0 && sx <= w && sy >= 0 && sy <= h && (native || distance <= hitTolerance) ? [{value,x,y,sx,sy,distance}] : [];
  });
}

/** Choose the nearest visible curve, preferring the sidebar selection at exact ties. */
export function nearestGraphHit(hits: ReturnType<typeof inspectGraph>, focused: string | null) {
  return hits.reduce<(typeof hits)[number] | undefined>((best, hit) =>
    !best || hit.distance < best.distance || (hit.distance === best.distance && hit.value.id === focused) ? hit : best, undefined);
}
