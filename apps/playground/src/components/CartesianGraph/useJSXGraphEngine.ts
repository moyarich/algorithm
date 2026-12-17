import { useLayoutEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import { createGraphEngine, disposeGraphEngine, navigationOptions, sameGraphBounds, updateGraphTheme, type GraphBoardReadyHandler, type GraphEngine } from "./jsxGraphEngine.js";
import { readGraphBoardTheme, type GraphBoardTheme } from "./graphBoardTheme.js";
import { reconcileNativeExpressions } from "./nativeGraphExpressions.js";
import { reconcileNativeMarkers } from "./nativeGraphMarkers.js";
import { isGraphBounds } from "./graphViewport.js";
import type { CompiledGraphValue, GraphAxis, GraphBounds, GraphBoardOptions } from "./graphTypes.js";

type EngineOptions = {
  view: GraphBounds;
  setView: Dispatch<SetStateAction<GraphBounds>>;
  values: readonly CompiledGraphValue[];
  hidden: readonly string[];
  focused: string | null;
  axis: GraphAxis;
  onBoardReady?: GraphBoardReadyHandler;
  boardOptions?: GraphBoardOptions;
  controlledViewport?: boolean;
  showEndpoints: boolean;
};

/** Own the native board lifetime, synchronize its viewport and reconcile managed graph objects. */
export function useJSXGraphEngine(host: RefObject<HTMLDivElement | null>, options: EngineOptions) {
  const current = useRef(options);
  current.current = options;
  const [engine, setEngine] = useState<GraphEngine | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [theme, setTheme] = useState<GraphBoardTheme | null>(null);
  const syncing = useRef(false);
  const releaseConsumer = useRef<(() => void) | undefined>(undefined);

  useLayoutEffect(() => {
    const element = host.current;
    if (!element) return;
    let owned: GraphEngine | undefined;
    let pendingFrame = 0;
    const refreshTheme = () => {
      const next = readGraphBoardTheme(element);
      setTheme(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
      return next;
    };
    const measure = () => {
      const { width: w, height: h } = element.getBoundingClientRect();
      if (w <= 0 || h <= 0) return;
      setSize(previous => previous.w === w && previous.h === h ? previous : { w, h });
      const resolvedTheme = refreshTheme();
      if (owned) {
        const board = owned.board;
        // Native resizeContainer preserves the existing bounding box.
        if (current.current.boardOptions?.resize?.enabled !== false && (board.canvasWidth !== w || board.canvasHeight !== h)) {
          board.resizeContainer(w,h,true);
        }
      } else {
        const initial = current.current;
        owned = createGraphEngine(element, initial.view, resolvedTheme, initial.axis, initial.boardOptions);
        const board = owned.board;
        board.on("boundingbox", () => {
          if (syncing.current) return;
          const next = board.getBoundingBox();
          if (!isGraphBounds(next)) {
            syncing.current = true;
            try { board.setBoundingBox(current.current.view, board.keepaspectratio); }
            finally { syncing.current = false; }
            return;
          }
          current.current.setView(previous => sameGraphBounds(previous, next) ? previous : [...next]);
          if (current.current.controlledViewport) {
            // Native navigation is optimistic. Reconcile with the latest accepted React prop before painting.
            cancelAnimationFrame(pendingFrame);
            pendingFrame = requestAnimationFrame(() => {
              if (!owned) return;
              syncing.current = true;
              try { if (!sameGraphBounds(board.getBoundingBox(), current.current.view)) board.setBoundingBox(current.current.view, board.keepaspectratio, "update"); }
              finally { syncing.current = false; }
            });
          }
        });
        setEngine(owned);
      }
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    // Watch only ancestors, not the constantly changing native SVG subtree.
    const mutation = new MutationObserver(refreshTheme);
    for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
      mutation.observe(ancestor, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-mode", "data-color-scheme"] });
    }
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    preference.addEventListener("change", refreshTheme);
    return () => {
      cancelAnimationFrame(pendingFrame);
      resize.disconnect();
      mutation.disconnect();
      preference.removeEventListener("change", refreshTheme);
      try { releaseConsumer.current?.(); }
      finally {
        releaseConsumer.current = undefined;
        if (owned) disposeGraphEngine(owned);
        setEngine(null);
      }
    };
  }, [host]);

  const { view, values, hidden, focused, axis, onBoardReady, boardOptions, showEndpoints } = options;

  useLayoutEffect(() => {
    if (!engine) return;
    syncing.current = true;
    try {
      const board = engine.board;
      if (isGraphBounds(view) && !sameGraphBounds(board.getBoundingBox(),view)) board.setBoundingBox(view,board.keepaspectratio,"update");
    }
    finally { syncing.current = false; }
  }, [engine, view]);

  useLayoutEffect(() => {
    if (!engine) return;
    engine.board.setAttribute(navigationOptions(axis, boardOptions));
  }, [engine, axis, boardOptions]);

  useLayoutEffect(() => {
    if (!engine || !theme) return;
    updateGraphTheme(engine,theme,boardOptions);
  }, [engine,theme,boardOptions]);

  useLayoutEffect(() => {
    if (!engine || !theme) return;
    reconcileNativeExpressions(engine,values,hidden,focused,theme);
  }, [engine,values,hidden,focused,theme]);

  // Only integer samples require viewport-dependent membership. Native endpoints move with the board.
  const markerView = values.some(value => value.integerOnly && !hidden.includes(value.id)) ? view : null;
  useLayoutEffect(() => {
    if (!engine || !theme) return;
    const {board,markers} = engine;
    if (!markers.size && !values.some(value => value.integerOnly || (showEndpoints && value.domain))) return;
    board.suspendUpdate();
    try {
      reconcileNativeMarkers(board,markers,values,hidden,focused,board.getBoundingBox(),showEndpoints,theme);
    } finally {
      board.unsuspendUpdate();
    }
  }, [engine,values,hidden,focused,markerView,theme,showEndpoints]);

  useLayoutEffect(() => {
    if (!engine || !onBoardReady) return;
    const cleanup = onBoardReady(engine.board);
    let active = true;
    const release = () => {
      if (!active) return;
      active = false;
      if (typeof cleanup === "function") cleanup();
    };
    releaseConsumer.current = release;
    return () => {
      release();
      if (releaseConsumer.current === release) releaseConsumer.current = undefined;
    };
  }, [engine, onBoardReady]);

  return { size, board: engine?.board ?? null, curves: engine?.curves, markers: engine?.markers };
}
