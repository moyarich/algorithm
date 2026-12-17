import type { CompiledGraphValue } from "./graphTypes.js";
import JXG from "jsxgraph";
import { inDomain, type Point } from "./graphExpressions.js";
import type { GraphBoard, GraphEngine } from "./CartesianGraphBoard.js";


// Native geometry utility is available at runtime but absent from the upstream declarations.
const geometry = (JXG as unknown as { Math: { Geometry: {
  projectCoordsToCurve: (x:number,y:number,t:number,curve:JXG.Functiongraph,board:GraphBoard) => [JXG.Coords,number];
}}}).Math.Geometry;

export type GraphHit = { value: CompiledGraphValue; x:number; y:number; sx:number; sy:number; distance:number };

/** Native hit testing; coordinate evaluation is solely for educational presentation. */
export function inspectGraph(board: GraphBoard | null, curves: GraphEngine["curves"] | undefined, markers: GraphEngine["markers"] | undefined, hover: Point | null, hidden: readonly string[]): GraphHit[] {
  if (!board || !hover) return [];
  const mouse = new JXG.Coords(JXG.COORDS_BY_SCREEN,[hover.x,hover.y],board,false);
  const [,x,y] = mouse.usrCoords;
  const hits: GraphHit[] = [];
  const add = (value: CompiledGraphValue, coords: JXG.Coords) => {
    const [,x,y] = coords.usrCoords;
    if (hidden.includes(value.id) || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const [,sx,sy] = coords.scrCoords;
    if (!Number.isFinite(sx) || !Number.isFinite(sy) || sx < 0 || sy < 0 || sx > board.canvasWidth || sy > board.canvasHeight) return;
    hits.push({value,x,y,sx,sy,distance:Math.hypot(sx-hover.x,sy-hover.y)});
  };
  for (const {point,markers: members} of markers?.values() ?? []) {
    // The runtime Point method is missing in JSXGraph's declaration.
    if (!(point as unknown as {hasPoint:(x:number,y:number)=>boolean}).hasPoint(hover.x,hover.y)) continue;
    for (const marker of members) add(marker.value,point.coords);
  }
  for (const {source,element} of curves?.values() ?? []) {
    if (hidden.includes(source.id) || !element.hasPoint(hover.x,hover.y)) continue;
    const [coords] = geometry.projectCoordsToCurve(x,y,x,element,board);
    if (inDomain(source,coords.usrCoords[1])) add(source,coords);
  }
  return hits;
}

/** Choose the nearest native hit, preferring the sidebar selection at exact ties. */
export function nearestGraphHit(hits: readonly GraphHit[], focused: string | null) {
  return hits.reduce<GraphHit | undefined>((best, hit) =>
    !best || hit.distance < best.distance || (hit.distance === best.distance && hit.value.id === focused) ? hit : best, undefined);
}
