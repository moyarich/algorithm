import { useLayoutEffect, useRef } from "react";
import JXG from "jsxgraph";
import { useJSXGraphBoard } from "./CartesianGraphContext.js";
import { registerGraphBoardCleanup, type GraphBoard } from "./jsxGraphEngine.js";

/** Native JSXGraph creation arguments. Parents can contain coordinates, functions or native objects. */
export type GraphElementProps<T extends NativeElement = NativeElement> = {
  type: string;
  parents?: readonly unknown[];
  attributes?: Record<string, unknown>;
  /** Native JSXGraph events. Handlers are refreshed without recreating geometry. */
  events?: GraphElementEvents;
  /** Apply controlled geometry using the native API after creation and subsequent React commits. */
  update?: (element: T, board: GraphBoard) => void;
  /** Called after creation. Return optional cleanup for subscriptions. */
  onCreate?: (element: T, board: GraphBoard) => void | (() => void);
};

/** Native factory uses JSXGraph’s own overloads to infer the element type. Keep construction dependencies in React key. */
export type GraphElementFactoryProps<T extends NativeElement> = Omit<GraphElementProps<T>, "type" | "parents" | "attributes"> & {
  create: (board: GraphBoard) => T;
};

/** JSXGraph compositions expose their children at runtime, but not in the upstream declaration. */
function removeNativeElement(board: GraphBoard, element: unknown, seen = new Set<unknown>()) {
  if (!element || typeof element !== "object" || seen.has(element)) return;
  seen.add(element);
  if (Array.isArray(element)) {
    for (const child of [...element].reverse()) removeNativeElement(board, child, seen);
  } else if ("id" in element && typeof element.id === "string") {
    if (board.objects[element.id] === element) board.removeObject(element as JXG.GeometryElement);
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

export type NativeElement = JXG.GeometryElement | JXG.GeometryElement[] | JXG.Composition;
export type GraphElementEvents = Record<string, (element: JXG.GeometryElement, ...args: unknown[]) => void>;

/** Attributes are merged by JSXGraph, including nested sub-element options. */
function isOptions(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
}

// JSXGraph normalizes nested keys itself, preserving references to native objects.
const nativeOptions = JXG as unknown as { keysToLowerCase: (options: Record<string,unknown>) => Record<string,unknown> };
function normalizeOptions(value: Record<string, unknown>): Record<string, unknown> {
  return nativeOptions.keysToLowerCase(value);
}

function attributePatch(previous: Record<string, unknown>, next: Record<string, unknown>, defaults: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(previous), ...Object.keys(next)])) {
    if (!Object.hasOwn(next,key)) {
      if (Object.hasOwn(defaults,key)) patch[key] = defaults[key];
      else patch[key] = undefined;
    } else if (isOptions(next[key])) {
      const nested = attributePatch(isOptions(previous[key]) ? previous[key] : {}, next[key], isOptions(defaults[key]) ? defaults[key] : {});
      if (Object.keys(nested).length) patch[key] = nested;
    } else if (!sameInput(previous[key],next[key])) {
      patch[key] = next[key];
    }
  }
  return patch;
}

type NativeTarget = { element: JXG.GeometryElement; defaults: Record<string,unknown> };

function captureTargets(element: unknown, defaults: Record<string,unknown>, seen = new Set<unknown>()): NativeTarget[] {
  if (!element || typeof element !== "object" || seen.has(element)) return [];
  seen.add(element);
  if (Array.isArray(element)) return element.flatMap(child => captureTargets(child,defaults,seen));
  if ("getAttributes" in element && typeof element.getAttributes === "function" && "id" in element) {
    const native = element as unknown as JXG.GeometryElement;
    return [{element:native, defaults}];
  }
  if ("elements" in element && element.elements && typeof element.elements === "object") return Object.values(element.elements).flatMap(child => captureTargets(child,defaults,seen));
  return [];
}

function applyAttributes(targets: NativeTarget[], previous: Record<string,unknown>, next: Record<string,unknown>) {
  for (const {element,defaults} of targets) {
    const patch = attributePatch(previous,next,defaults);
    if (Object.keys(patch).length) element.setAttribute(patch);
  }
}

const emptyParents: readonly unknown[] = [];
const emptyAttributes: Record<string, unknown> = {};

/**
 * Declarative lifetime for native JSXGraph elements. Equivalent coordinate arrays
 * preserve native identity. Changed parents recreate the element; changed attributes
 * are applied using native setAttribute. Removed options restore the native
 * defaults resolved from board options, including nested options.
 */
export function GraphElement<T extends NativeElement>(props: GraphElementFactoryProps<T>): null;
export function GraphElement(props: GraphElementProps): null;
export function GraphElement(props: GraphElementProps | GraphElementFactoryProps<NativeElement>) {
  const factory = "create" in props ? props.create : undefined;
  const type = "type" in props ? props.type : "";
  const parents = "parents" in props ? props.parents ?? emptyParents : emptyParents;
  const attributes = "attributes" in props ? props.attributes ?? emptyAttributes : emptyAttributes;
  const {events,onCreate,update} = props;
  const board = useJSXGraphBoard();
  const handlers = useRef(events);
  handlers.current = events;
  const subscriptions = useRef(new Map<JXG.GeometryElement, Map<string, (...args: unknown[]) => void>>());
  const clearSubscriptions = () => {
    for (const [element,listeners] of subscriptions.current) for (const [name,listener] of listeners) element.off(name,listener);
    subscriptions.current.clear();
  };
  const instance = useRef<{board: GraphBoard; type: string; factory: boolean; parents: readonly unknown[]; attributes: Record<string,unknown>; element: NativeElement; targets: NativeTarget[]; release: () => void} | null>(null);

  useLayoutEffect(() => {
    const current = instance.current;
    if (current && (current.board !== board || current.type !== type || current.factory !== !!factory || !sameInput(current.parents,parents))) {
      clearSubscriptions();
      current.release();
      instance.current = null;
    }
    if (!board) return;
    if (!instance.current) {
      const normalized = normalizeOptions(attributes);
      const defaults = factory ? {} : normalizeOptions(JXG.copyAttributes({},board.options,type) as Record<string,unknown>);
      const element = factory ? factory(board) : board.create(type,[...parents],attributes);
      const targets = captureTargets(element,defaults);
      let cleanup: void | (() => void);
      try { cleanup = onCreate?.(element,board); }
      catch (error) { removeNativeElement(board,element); throw error; }
      let active = true;
      let unregister = () => {};
      const release = () => {
        if (!active) return;
        active = false;
        unregister();
        clearSubscriptions();
        try { if (typeof cleanup === "function") cleanup(); }
        finally { removeNativeElement(board,element); }
      };
      instance.current = {board,type,factory:!!factory,parents,attributes:normalized,element,targets,release};
      unregister = registerGraphBoardCleanup(board,release);
    } else {
      const normalized = normalizeOptions(attributes);
      if (!sameInput(instance.current.attributes,normalized)) {
        applyAttributes(instance.current.targets,instance.current.attributes,normalized);
        instance.current.attributes = normalized;
        board.update();
      }
    }
    if (instance.current && update) update(instance.current.element,board);
  });

  useLayoutEffect(() => {
    const names = new Set(Object.keys(handlers.current ?? {}));
    for (const {element} of instance.current?.targets ?? []) {
      let listeners = subscriptions.current.get(element);
      if (!listeners) { listeners = new Map(); subscriptions.current.set(element,listeners); }
      for (const [name,listener] of listeners) {
        if (!names.has(name)) { element.off(name,listener); listeners.delete(name); }
      }
      for (const name of names) {
        if (listeners.has(name)) continue;
        const listener = (...args: unknown[]) => handlers.current?.[name]?.(element,...args);
        element.on(name,listener);
        listeners.set(name,listener);
      }
    }
  });

  useLayoutEffect(() => () => {
    const current = instance.current;
    instance.current = null;
    clearSubscriptions();
    current?.release();
  }, []);
  return null;
}
