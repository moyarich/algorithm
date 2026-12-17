import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { inspectGraph, nearestGraphHit } from "./inspectGraph.js";
import type { GraphTextField } from "./GraphValueText.js";
import type { CompiledGraphValue, GraphBounds, CurveTooltipRenderer, GraphInteractionConfig, GraphAxesConfig, GraphGridConfig, GraphBoardOptions } from "./graphTypes.js";
import type { GraphBoardReadyHandler } from "./jsxGraphEngine.js";
import { collectGraphMarkers } from "./graphMarkers.js";
import { nativeGraphTransform } from "./nativeGraphTransform.js";
import { GraphMarkerLayer } from "./GraphMarkerLayer.js";
import { GraphCurveTooltip } from "./GraphCurveTooltip.js";
import { useJSXGraphEngine } from "./useJSXGraphEngine.js";

/** Native JSXGraph surface with independently rendered React marker and tooltip layers. */
export function CartesianGraphBoard({ values, hidden, focused, view, setView, axis, showCoordinates, showEndpoints, tooltipFields, renderTooltip, debugKeepTooltips, interaction, axes, grid, onBoardReady, boardOptions, inspectionReset, controlledViewport }: {
  values: readonly CompiledGraphValue[];
  hidden: readonly string[];
  focused: string | null;
  view: GraphBounds;
  setView: React.Dispatch<React.SetStateAction<GraphBounds>>;
  axis: "both" | "x" | "y";
  showCoordinates: boolean;
  showEndpoints: boolean;
  tooltipFields?: readonly GraphTextField[] | false;
  renderTooltip?: CurveTooltipRenderer;
  debugKeepTooltips?: boolean;
  interaction?: GraphInteractionConfig;
  axes?: GraphAxesConfig;
  grid?: GraphGridConfig;
  onBoardReady?: GraphBoardReadyHandler;
  boardOptions?: GraphBoardOptions;
  inspectionReset: number;
  controlledViewport?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const host = useRef<HTMLDivElement>(null);
  const { size, board } = useJSXGraphEngine(host, { values, hidden, focused, view, setView, axis, interaction, axes, grid, onBoardReady, boardOptions, controlledViewport });
  const { w, h } = size;
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Set<number>());
  const inspectPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.buttons !== 0 || pointers.current.size || interaction?.hover === false) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    setHover(x >= 0 && x <= rect.width && y >= 0 && y <= rect.height ? { x, y } : null);
  };
  useEffect(() => {
    const end = (event: globalThis.PointerEvent) => {
      pointers.current.delete(event.pointerId);
      if (!pointers.current.size) setDragging(false);
    };
    const blur = () => { pointers.current.clear(); setDragging(false); setHover(null); };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("blur", blur);
    };
  }, []);
  const inspected = inspectGraph(values, hidden, view, size, interaction?.hover === false ? null : hover, interaction?.hitTolerance, board);
  const nearest = dragging ? undefined : nearestGraphHit(inspected, focused);
  const [retained, setRetained] = useState<typeof nearest>();
  useEffect(() => {
    if (debugKeepTooltips && nearest) setRetained(previous => previous?.value === nearest.value && previous.x === nearest.x && previous.y === nearest.y ? previous : nearest);
  }, [debugKeepTooltips, nearest]);
  useEffect(() => { if (!debugKeepTooltips) setRetained(undefined); }, [debugKeepTooltips]);
  useEffect(() => { setHover(null); setRetained(undefined); }, [inspectionReset]);
  const transform = board ? nativeGraphTransform(board) : null;
  const saved = transform && debugKeepTooltips && retained && !hidden.includes(retained.value.id) && values.includes(retained.value)
    ? { ...retained, sx: transform.px(retained.x), sy: transform.py(retained.y) } : undefined;
  const hit = dragging || interaction?.hover === false ? undefined : nearest ?? (saved && saved.sx >= 0 && saved.sx <= w && saved.sy >= 0 && saved.sy <= h ? saved : undefined);
  const markerGroups = useMemo(() => collectGraphMarkers(values.filter(value => !hidden.includes(value.id)), view, showEndpoints), [values, hidden, view, showEndpoints]);
  const hasMarker = !!hit && markerGroups.some(group => group.some(marker => marker.value.id === hit.value.id && marker.x === hit.x && marker.y === hit.y));
  const cursor = dragging ? "grabbing" : nearest && tooltipFields !== false && (showCoordinates || renderTooltip || tooltipFields === undefined || tooltipFields?.length) ? "none" : interaction?.pan === false ? "default" : "grab";
  return <div className="cartesian-graph-board-wrap"
    onPointerDownCapture={event => {
      if (event.button !== 0) return;
      pointers.current.add(event.pointerId); setHover(null); setDragging(true);
    }}
    onPointerMoveCapture={inspectPointer}
    onPointerUpCapture={event => { pointers.current.delete(event.pointerId); if (!pointers.current.size) { setDragging(false); inspectPointer(event); } }}
    onPointerLeave={() => setHover(null)}>
    <div id={`cartesian-graph-board-${id}`} ref={host} className="cartesian-graph-board" data-engine="jsxgraph" data-cursor={cursor}
      style={{ touchAction: interaction?.pan === false && interaction?.pinchZoom === false ? "auto" : "none" }} />
    <GraphMarkerLayer values={values} hidden={hidden} focused={focused} view={view} size={size} showEndpoints={showEndpoints} board={board} />
    {hit && <GraphCurveTooltip hit={hit} coordinatePrecision={interaction?.coordinatePrecision} showPoint={!hasMarker} width={w} height={h} fields={tooltipFields} renderTooltip={renderTooltip} showCoordinates={showCoordinates} />}
  </div>;
}
