import type { CompiledGraphValue } from "./graphTypes.js";
import { inDomain, safeEvaluate, type Point } from "./graphGeometry.js";
import type { GraphBoard, GraphEngine } from "./jsxGraphEngine.js";
import { nativeGraphTransform } from "./nativeGraphTransform.js";

export type GraphHit = { value: CompiledGraphValue; x:number; y:number; sx:number; sy:number; distance:number };

/** Native hit testing; coordinate evaluation is solely for educational presentation. */
export function inspectGraph(board: GraphBoard | null, curves: GraphEngine["curves"] | undefined, markers: GraphEngine["markers"] | undefined, hover: Point | null, hidden: readonly string[]): GraphHit[] {
  if (!board || !hover) return [];
  const transform = nativeGraphTransform(board);
  const hits: GraphHit[] = [];
  const add = (value: CompiledGraphValue, x:number, y:number) => {
    if (hidden.includes(value.id) || !Number.isFinite(y)) return;
    const sx = transform.px(x), sy = transform.py(y);
    if (sx < 0 || sy < 0 || sx > board.canvasWidth || sy > board.canvasHeight) return;
    hits.push({value,x,y,sx,sy,distance:Math.hypot(sx-hover.x,sy-hover.y)});
  };
  for (const {point,markers: members} of markers?.values() ?? []) {
    // The runtime Point method is missing in JSXGraph's declaration.
    if (!(point as unknown as {hasPoint:(x:number,y:number)=>boolean}).hasPoint(hover.x,hover.y)) continue;
    for (const marker of members) add(marker.value,marker.x,marker.y);
  }
  const x = transform.x(hover.x);
  for (const {source,element} of curves?.values() ?? []) {
    if (hidden.includes(source.id) || !inDomain(source,x) || !element.hasPoint(hover.x,hover.y)) continue;
    add(source,x,safeEvaluate(source,x));
  }
  return hits;
}

/** Choose the nearest native hit, preferring the sidebar selection at exact ties. */
export function nearestGraphHit(hits: readonly GraphHit[], focused: string | null) {
  return hits.reduce<GraphHit | undefined>((best, hit) =>
    !best || hit.distance < best.distance || (hit.distance === best.distance && hit.value.id === focused) ? hit : best, undefined);
}
