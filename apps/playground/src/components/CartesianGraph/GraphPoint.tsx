import { useLayoutEffect, useRef } from "react";
import type JXG from "jsxgraph";
import { GraphElement, type GraphElementEvents } from "./GraphElement.js";

export type GraphPointPosition = [x: number, y: number];
export type GraphPointProps = {
  /** Controlled coordinates. Without this prop, the native point owns its position. */
  position?: GraphPointPosition;
  defaultPosition?: GraphPointPosition;
  onPositionChange?: (position: GraphPointPosition) => void;
  attributes?: Partial<JXG.PointAttributes> & Record<string,unknown>;
  events?: GraphElementEvents;
  onCreate?: (point: JXG.Point) => void | (() => void);
};

/** Point with optional React-controlled coordinates and native drag events. */
export function GraphPoint({ position, defaultPosition = [0,0], onPositionChange, attributes, events, onCreate }: GraphPointProps) {
  const initial = useRef(position ?? defaultPosition);
  const native = useRef<JXG.Point | null>(null);
  const latest = useRef(position);
  latest.current = position;
  const frame = useRef(0);
  const reconcile = () => {
    const point = native.current, next = latest.current;
    if (point && next && (point.X() !== next[0] || point.Y() !== next[1])) point.moveTo(next,0);
  };
  useLayoutEffect(reconcile);
  useLayoutEffect(() => () => cancelAnimationFrame(frame.current),[]);
  return <GraphElement type="point" parents={initial.current} attributes={attributes}
    onCreate={element => {
      const point = element as JXG.Point;
      native.current = point;
      reconcile();
      const cleanup = onCreate?.(point);
      return () => { native.current = null; cancelAnimationFrame(frame.current); if (typeof cleanup === "function") cleanup(); };
    }}
    events={{...events, drag: (element,...args) => {
      const point = element as JXG.Point;
      onPositionChange?.([point.X(),point.Y()]);
      events?.drag?.(element,...args);
      if (latest.current) { cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(reconcile); }
    }}} />;
}
