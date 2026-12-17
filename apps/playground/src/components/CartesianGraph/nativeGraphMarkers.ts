import type JXG from "jsxgraph";
import type { GraphBoard } from "./jsxGraphEngine.js";
import type { GraphBoardTheme } from "./graphBoardTheme.js";
import type { CompiledGraphValue, GraphBounds } from "./graphTypes.js";
import { collectGraphMarkers, type GraphMarker } from "./graphMarkers.js";

export type NativeMarker = { point: JXG.Point; markers: readonly GraphMarker[]; appearance: string };

/** Own only expression markers. JSXGraph renders, clips and hit-tests each point. */
export function reconcileNativeMarkers(board: GraphBoard, owned: Map<string, NativeMarker>, values: readonly CompiledGraphValue[], hidden: readonly string[], focused: string | null, view: GraphBounds, showEndpoints: boolean, theme: GraphBoardTheme) {
  const active = values.filter(value => !hidden.includes(value.id));
  const groups = collectGraphMarkers(active,view,showEndpoints);
  const desired = new Set<string>();
  const focusVisible = active.some(value => value.id === focused);
  for (const group of groups) {
    // Keep coincident points at their mathematical location. A closed marker is
    // drawn over an open marker at the same coordinates, with an outer open ring.
    const selected = group.filter(marker => marker.value.id === focused);
    const shown = selected.length ? selected : group;
    for (const open of [true,false]) {
      const members = shown.filter(marker => marker.open === open);
      if (!members.length) continue;
      const {x,y,value} = members[0];
      const key = `${x}:${y}:${open}`;
      desired.add(key);
      const opacity = focusVisible && !selected.length ? theme.dimmedOpacity : 1;
      const size = (members.some(marker => marker.kind === "endpoint") ? theme.endpointSize : theme.discreteSize) / 2;
      const attributes = {
        name: "", withLabel: false, fixed: true, highlight: false, face: "o",
        size: open && shown.some(marker => !marker.open) ? size + theme.endpointRingWidth : size,
        strokeColor: value.color, fillColor: open ? theme.endpointBackground : value.color,
        strokeWidth: open ? theme.endpointRingWidth : 0,
        strokeOpacity: opacity, fillOpacity: opacity, layer: open ? 9 : 10,
      } as JXG.PointAttributes;
      const appearance = JSON.stringify(attributes);
      let native = owned.get(key);
      if (!native) {
        native = {point:board.create("point",[x,y],attributes),markers:members,appearance};
        owned.set(key,native);
      } else {
        if (native.appearance !== appearance) {
          native.point.setAttribute(attributes);
          native.appearance = appearance;
        }
        native.markers = members;
      }
      const node = (native.point as unknown as {rendNode?: Element}).rendNode;
      const ids = group.map(marker => marker.value.id).join(" ");
      if (node && node.getAttribute("data-curves") !== ids) node.setAttribute("data-curves",ids);
      if (node && !node.hasAttribute("data-marker")) {
        node.setAttribute("data-x",String(x));
        node.setAttribute("data-y",String(y));
        node.setAttribute("data-marker",open ? "open" : "closed");
      }
    }
  }
  for (const [key,native] of owned) if (!desired.has(key)) { board.removeObject(native.point); owned.delete(key); }
}
