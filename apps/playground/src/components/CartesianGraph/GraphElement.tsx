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

/** Compare coordinate arrays and plain option objects, but preserve native object/function identity. */
function sameInput(a: unknown, b: unknown): boolean {
  if (Object.is(a,b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value,i) => sameInput(value,b[i]));
  if (!a || !b || typeof a !== "object" || typeof b !== "object" ||
      Object.getPrototypeOf(a) !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype) return false;
  // Native JSXGraph objects can also be plain objects; never traverse a board or element.
  if ("id" in a || "id" in b || "board" in a || "board" in b) return false;
  const left = a as Record<string,unknown>, right = b as Record<string,unknown>;
  return Object.keys(left).length === Object.keys(right).length && Object.keys(left).every(key => Object.hasOwn(right,key) && sameInput(left[key],right[key]));
}

type NativeElement = JXG.GeometryElement | JXG.GeometryElement[] | JXG.Composition;

function updateNativeAttributes(element: NativeElement, attributes: Record<string,unknown>) {
  if (Array.isArray(element)) {
    for (const child of element) updateNativeAttributes(child,attributes);
  } else {
    element.setAttribute(attributes);
  }
}

const emptyParents: readonly unknown[] = [];
const emptyAttributes: Record<string, unknown> = {};

/**
 * Declarative lifetime for native JSXGraph elements. Equivalent coordinate arrays
 * preserve native identity. Changed parents recreate the element; changed attributes
 * are applied using native setAttribute. Removing an attribute requires a new key
 * when the JSXGraph default must be restored.
 */
export function GraphElement({ type, parents = emptyParents, attributes = emptyAttributes, onCreate }: GraphElementProps) {
  const board = useJSXGraphBoard();
  const instance = useRef<{board: GraphBoard; type: string; parents: readonly unknown[]; attributes: Record<string,unknown>; element: NativeElement; release: () => void} | null>(null);

  useLayoutEffect(() => {
    const current = instance.current;
    if (current && (current.board !== board || current.type !== type || !sameInput(current.parents,parents))) {
      current.release();
      instance.current = null;
    }
    if (!board) return;
    if (!instance.current) {
      const element = board.create(type,[...parents],attributes);
      const cleanup = onCreate?.(element,board);
      instance.current = {board,type,parents,attributes,element,release: () => {
        try { if (typeof cleanup === "function") cleanup(); }
        finally { removeNativeElement(board,element); }
      }};
    } else if (!sameInput(instance.current.attributes,attributes)) {
      const changed = Object.fromEntries(Object.entries(attributes).filter(([key,value]) => !sameInput(instance.current?.attributes[key],value)));
      updateNativeAttributes(instance.current.element,changed);
      instance.current.attributes = attributes;
      board.update();
    }
  });

  useLayoutEffect(() => () => {
    const current = instance.current;
    instance.current = null;
    current?.release();
  }, []);
  return null;
}
