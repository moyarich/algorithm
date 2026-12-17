import { useMemo, type CSSProperties } from "react";
import { collectGraphMarkers, type GraphMarker } from "./graphMarkers.js";
import type { GraphBoard } from "./jsxGraphEngine.js";
import { nativeGraphTransform } from "./nativeGraphTransform.js";
import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";

function markerColors(markers: readonly GraphMarker[]) {
  if (markers.length === 1) return markers[0].value.color;
  return `conic-gradient(${markers.map((marker,i) => `${marker.value.color} ${100*i/markers.length}% ${100*(i+1)/markers.length}%`).join(", ")})`;
}

export function GraphMarkerLayer({ values, hidden, focused, view, size, showEndpoints, board }: {
  values: readonly CompiledGraphValue[];
  hidden: readonly string[];
  focused: string | null;
  view: GraphBounds;
  size: {w:number;h:number};
  showEndpoints: boolean;
  board: GraphBoard | null;
}) {
  const active = useMemo(() => values.filter(value => !hidden.includes(value.id)), [values,hidden]);
  const groups = useMemo(() => collectGraphMarkers(active,view,showEndpoints), [active,view,showEndpoints]);
  if (!board || !size.w || !size.h) return null;
  const {px,py} = nativeGraphTransform(board);
  const focusedVisible = active.some(value=>value.id===focused);
  return <div className="cartesian-graph-markers" aria-hidden="true">
    {groups.map(group => {
      const {x,y} = group[0];
      const selected = group.filter(marker=>marker.value.id===focused);
      const shown = selected.length ? selected : group;
      const closed = shown.filter(marker=>!marker.open);
      const open = shown.filter(marker=>marker.open);
      const endpoint = shown.some(marker=>marker.kind==="endpoint");
      const closedEndpoint = shown.some(marker=>marker.kind==="endpoint" && !marker.open);
      const discrete = shown.some(marker=>marker.kind==="discrete");
      return <span key={`${x}:${y}`} className={`cartesian-graph-point${endpoint?" cartesian-graph-endpoint":""}${discrete?" cartesian-graph-discrete-point":""}${open.length?" cartesian-graph-open-endpoint":""}${closedEndpoint?" cartesian-graph-closed-endpoint cartesian-graph-closed-point":""}`} data-x={x} data-y={y} data-curves={group.map(marker=>marker.value.id).join(" ")} style={{
        left:px(x),top:py(y),opacity:focusedVisible && !selected.length ? "var(--_cg-dimmed-opacity)" : 1,
        "--_cg-point-fill":closed.length?markerColors(closed):"var(--cartesian-graph-open-endpoint-background, var(--_cg-background))",
        "--_cg-point-ring":open.length?markerColors(open):"transparent",
      } as CSSProperties}><span className="cartesian-graph-point-center" /></span>;
    })}
  </div>;
}
