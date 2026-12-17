import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { graphEndpoints, inDomain, safeEvaluate } from "./graphGeometry.js";

export type GraphMarker = { x:number; y:number; open:boolean; kind:"endpoint" | "discrete"; value:CompiledGraphValue };

/** Group only mathematically coincident points, never nearby screen pixels. */
export function groupGraphMarkers(markers: readonly GraphMarker[]) {
  const groups = new Map<string, GraphMarker[]>();
  for (const marker of markers) {
    const key = `${marker.x}:${marker.y}`;
    const group = groups.get(key);
    if (group) {
      if (!group.some(item => item.value.id === marker.value.id && item.open === marker.open)) group.push(marker);
    } else groups.set(key, [marker]);
  }
  return [...groups.values()];
}

export function collectGraphMarkers(values: readonly CompiledGraphValue[], [l,t,r,b]: GraphBounds, showEndpoints: boolean) {
  const markers: GraphMarker[] = [];
  for (const value of values) {
    if (value.integerOnly) {
      const start = Math.ceil(Math.max(l,value.domain?.[0] ?? l));
      const end = Math.floor(Math.min(r,value.domain?.[1] ?? r));
      // Anchor downsampling to integer multiples, so panning does not replace every point.
      const step = Math.max(1,Math.ceil((end-start+1)/2000));
      for (let x=Math.ceil(start/step)*step; x<=end; x+=step) {
        if (x+step === x) break;
        if (!inDomain(value,x)) continue;
        const y = safeEvaluate(value,x);
        if (Number.isFinite(y) && y>=b && y<=t) markers.push({x,y,open:false,kind:"discrete",value});
      }
    } else if (showEndpoints) {
      for (const point of graphEndpoints(value)) {
        // Finite endpoints are permanent native points. JSXGraph clips them.
        markers.push({...point,kind:"endpoint",value});
      }
    }
  }
  return groupGraphMarkers(markers);
}
