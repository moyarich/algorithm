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
        // Native compositions may contain multiple geometry elements.
        if (Array.isArray(element)) board.removeObject(element);
        else if ("id" in element) board.removeObject(element as JXG.GeometryElement);
        else {
          const composition = element as JXG.Composition;
          for (const child of Object.values(composition.elements)) {
            if ("id" in child) board.removeObject(child as JXG.GeometryElement);
          }
        }
      }
    };
  }, [board, type, parents, attributes]);
  return null;
}
