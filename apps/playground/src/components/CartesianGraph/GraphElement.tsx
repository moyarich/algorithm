import { useLayoutEffect, useRef } from "react";
import type JXG from "jsxgraph";
import { useJSXGraphBoard } from "./CartesianGraphContext.js";
import type { GraphBoard } from "./jsxGraphEngine.js";

/** Native JSXGraph creation arguments. Parents can contain coordinates, functions or native objects. */
export type GraphElementProps = {
  type: string;
  parents?: readonly unknown[];
  attributes?: Record<string, unknown>;
  /** Called after creation. Return optional cleanup for subscriptions. */
  onCreate?: (element: JXG.GeometryElement | JXG.GeometryElement[] | JXG.Composition, board: GraphBoard) => void | (() => void);
};

/** JSXGraph compositions expose their children at runtime, but not in the upstream declaration. */
function removeNativeElement(board: GraphBoard, element: unknown, seen = new Set<unknown>()) {
  if (!element || typeof element !== "object" || seen.has(element)) return;
  seen.add(element);
  if (Array.isArray(element)) {
    for (const child of [...element].reverse()) removeNativeElement(board, child, seen);
  } else if ("id" in element && typeof element.id === "string") {
    board.removeObject(element as JXG.GeometryElement);
  } else if ("elements" in element && element.elements && typeof element.elements === "object") {
    for (const child of Object.values(element.elements).reverse()) removeNativeElement(board, child, seen);
  }
}

const emptyParents: readonly unknown[] = [];
const emptyAttributes: Record<string, unknown> = {};

/**
 * Declarative lifetime for any native JSXGraph element. Memoize parents and attributes
 * when preserving object identity (including a dragged point's position) matters.
 * This component does not render DOM or add an expression sidebar row.
 */
export function GraphElement({ type, parents = emptyParents, attributes = emptyAttributes, onCreate }: GraphElementProps) {
  const board = useJSXGraphBoard();
  const callback = useRef(onCreate);
  callback.current = onCreate;
  useLayoutEffect(() => {
    if (!board) return;
    const element = board.create(type, [...parents], attributes);
    const cleanup = callback.current?.(element, board);
    return () => {
      try { if (typeof cleanup === "function") cleanup(); }
      finally {
        removeNativeElement(board, element);
      }
    };
  }, [board, type, parents, attributes]);
  return null;
}
