import { useEffect, useLayoutEffect, useId, useRef, useState, type PointerEvent, type Dispatch, type RefObject, type SetStateAction } from "react";
import JXG from "jsxgraph";
import type { CompiledGraphValue, GraphAxis, GraphBounds, CurveTooltipRenderer, GraphInteractionConfig, GraphBoardOptions } from "./graphTypes.js";
import type { GraphTextField } from "./GraphValueText.js";
import { reconcileNativeExpressions, reconcileNativeMarkers, type NativeMarker } from "./graphExpressions.js";
import { GraphCurveTooltip, inspectGraph, nearestGraphHit } from "./GraphCurveTooltip.js";
import { isGraphBounds } from "./graphViewport.js";

/** Resolved public CSS theme tokens passed to the native JSXGraph elements. */
export type GraphBoardTheme = {
  axisColor: string;
  gridColor: string;
  tickColor: string;
  axisOpacity: number;
  gridOpacity: number;
  tickOpacity: number;
  axisDash: number;
  gridWidth: number;
  tickFontSize: number;
  tickDistance: number;
  curveWidth: number;
  selectedCurveWidth: number;
  dimmedOpacity: number;
  endpointSize: number;
  discreteSize: number;
  endpointRingWidth: number;
  endpointBackground: string;
};

export function readGraphBoardTheme(element: HTMLElement): GraphBoardTheme {
  const style = getComputedStyle(element);
  const token = (key: string, fallback: string) => style.getPropertyValue("--_cg-" + key).trim() || fallback;
  const number = (key: string, fallback: number, min = 0, max = 1000) => {
    const value = Number.parseFloat(token(key, String(fallback)));
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  };
  // JSXGraph accepts a dash style index rather than a Canvas dash array.
  const dash = token("axis-dash", "4 3");
  const dashIndex = /^[0-6]$/.test(dash) ? Number(dash) : dash === "none" ? 0 : 2;
  return {
    axisColor: token("axis-color", style.color),
    gridColor: token("grid-color", style.color),
    tickColor: token("tick-color", style.color),
    axisOpacity: number("axis-opacity", .45, 0, 1),
    gridOpacity: number("grid-opacity", .10, 0, 1),
    tickOpacity: number("tick-opacity", .65, 0, 1),
    axisDash: dashIndex,
    gridWidth: number("grid-width", 1, .1),
    tickFontSize: number("tick-font-size", Number.parseFloat(token("tick-font", "11px system-ui")) || 11, 1, 64),
    tickDistance: 65 / number("grid-density", 1.35, .1, 5),
    curveWidth: number("curve-width", 1.8, .1),
    selectedCurveWidth: number("selected-curve-width", 3, .1),
    dimmedOpacity: number("dimmed-opacity", .35, 0, 1),
    endpointSize: number("endpoint-size",8,1),
    discreteSize: number("discrete-size",7,1),
    endpointRingWidth: number("open-ring-width",1.5,.1),
    endpointBackground: token("endpoint-background",token("background","#fff")),
  };
}

/** Native JSXGraph board. Use this only for functionality not exposed by CartesianGraph. */
export type GraphBoard = JXG.Board;
/** Called when a board is ready. Optionally return a cleanup function for native objects/listeners. */
export type GraphBoardReadyHandler = (board: GraphBoard) => void | (() => void);

type ManagedCurve = { source: CompiledGraphValue; element: JXG.Functiongraph };
export type GraphEngine = {
  board: GraphBoard;
  curves: Map<string, ManagedCurve>;
  defaultGrids: JXG.Grid[];
  markers: Map<string, NativeMarker>;
};

/** Initial UI defaults. Native options take precedence. */
function navigationOptions(options?: GraphBoardOptions) {
  return {
    pan: { enabled: true, needShift: false, needTwoFingers: false, ...options?.pan },
    zoom: { enabled: options?.zoom !== false, wheel: true, needShift: false, factorX: 1.25, factorY: 1.25, pinch: true, pinchHorizontal: false, pinchVertical: false, ...(typeof options?.zoom === "object" ? options.zoom : {}) },
  };
}

type NativeZoom = { factorx:number; factory:number; pinch:boolean; pinchhorizontal:boolean; pinchvertical:boolean };
function nativeZoom(board:GraphBoard) {
  // JSXGraph normalizes attribute names to lowercase internally.
  return board.attr.zoom as unknown as NativeZoom;
}

/** Axis selection is a temporary UI override, not a replacement for native zoom configuration. */
function restrictZoom(board:GraphBoard, axis:GraphAxis, baseline:NativeZoom) {
  const zoom = {
    factorX: axis === "y" ? 1 : baseline.factorx,
    factorY: axis === "x" ? 1 : baseline.factory,
    pinch: axis === "both" ? baseline.pinch : false,
    pinchHorizontal: axis === "both" ? baseline.pinchhorizontal : axis === "x" && baseline.pinch,
    pinchVertical: axis === "both" ? baseline.pinchvertical : axis === "y" && baseline.pinch,
  };
  board.setAttribute({zoom});
}

// Native merge preserves functions and geometry references and handles nested attributes.
const nativeOptions = JXG as unknown as {
  mergeAttr: (defaults:object, overrides:object, toLower:boolean, ignoreUndefined:boolean) => void;
};

function axisAttributes(theme: GraphBoardTheme, native?: JXG.AxisAttributes, common?: JXG.AxisAttributes): JXG.AxisAttributes & { firstArrow: boolean; highlight: boolean; ticks: JXG.TicksOptions & JXG.TicksAttributes } {
  const defaults = {
    name: "",
    withLabel: false,
    visible: true,
    fixed: true,
    highlight: false,
    firstArrow: false,
    lastArrow: false,
    strokeColor: theme.axisColor,
    strokeOpacity: theme.axisOpacity,
    strokeWidth: theme.gridWidth,
    dash: theme.axisDash,
    label: { display: "internal" as const, fontSize: theme.tickFontSize, strokeColor: theme.tickColor, highlight: false },
    ticks: {
      visible: true,
      drawLabels: true,
      drawZero: false,
      insertTicks: true,
      minorTicks: 0,
      minTicksDistance: Math.max(1, Math.round(theme.tickDistance)),
      majorHeight: 4,
      strokeColor: theme.tickColor,
      strokeOpacity: theme.tickOpacity,
      label: { display: "internal" as const, fontSize: theme.tickFontSize, strokeColor: theme.tickColor, highlight: false },
    },
  };
  nativeOptions.mergeAttr(defaults, common ?? {}, false, true);
  nativeOptions.mergeAttr(defaults, native ?? {}, false, true);
  return defaults as ReturnTypeAxis;
}

type ReturnTypeAxis = JXG.AxisAttributes & { firstArrow: boolean; highlight: boolean; ticks: JXG.TicksOptions & JXG.TicksAttributes };

function gridAttributes(theme: GraphBoardTheme, grid?: GraphBoardOptions["grid"]) {
  const defaults = { visible: true, highlight: false, fixed: true, majorStep: "auto", minorElements: 0,
    major: { face: "line", strokeColor: theme.gridColor, strokeOpacity: theme.gridOpacity, strokeWidth: theme.gridWidth, drawZero: false } };
  if (typeof grid === "object") nativeOptions.mergeAttr(defaults,grid,false,true);
  return defaults;
}

/** Create a single native rendering surface; the React shell owns layout and actions. */
export function createGraphEngine(host: HTMLDivElement, view: GraphBounds, theme: GraphBoardTheme, options?: GraphBoardOptions): GraphEngine {
  // JSXGraph initializes its own default axes and grid, including their dependencies.
  const { boundingBox: _alias, boundingbox: _initial, ...native } = options ?? {};
  const attributes = {
    renderer: "svg", axis: true, keepAspectRatio: false,
    showNavigation: false, showCopyright: false, showInfobox: false,
    showFullscreen: false, showScreenshot: false,
    ...native,
  };
  // Pass all native options through; only layout, theme and UI navigation are adapted.
  const board = JXG.JSXGraph.initBoard(host, {
    ...attributes,
    boundingbox: [...view],
    // Common axis overrides must precede per-axis overrides.
    defaultAxes: { x: axisAttributes(theme, options?.defaultAxes?.x, typeof options?.axis === "object" ? options.axis : undefined), y: axisAttributes(theme, options?.defaultAxes?.y, typeof options?.axis === "object" ? options.axis : undefined) },
    grid: options?.grid === false ? false : gridAttributes(theme,options?.grid),
    resize: { enabled: false, throttle: 0 },
    ...navigationOptions(options),
  } as Partial<JXG.BoardAttributes>);
  return { board, curves: new Map(), markers: new Map(), defaultGrids: [...board.grids] as JXG.Grid[] };
}

/** Apply theme only when theme or board options change, not during navigation. */
export function updateGraphTheme(engine: GraphEngine, theme: GraphBoardTheme, options?: GraphBoardOptions) {
  const {board} = engine;
  board.suspendUpdate();
  try {
    // Runtime defaultAxes contains native elements (upstream declares the options shape).
    const axes = board.defaultAxes as unknown as {x?: JXG.Axis; y?: JXG.Axis} | undefined;
    for (const key of ["x","y"] as const) {
      const nativeAxis = axes?.[key];
      if (!nativeAxis) continue;
      const attrs = axisAttributes(theme,options?.defaultAxes?.[key],typeof options?.axis === 'object' ? options.axis : undefined);
      nativeAxis.setAttribute(attrs);
      nativeAxis.defaultTicks?.setAttribute(attrs.ticks);
    }
    const nativeGrid = gridAttributes(theme,options?.grid);
    for (const grid of engine.defaultGrids) grid.setAttribute({ ...nativeGrid, ...nativeGrid.major } as JXG.GridAttributes);
  } finally {
    board.unsuspendUpdate();
  }
}

/** Avoid feeding native floating-point roundoff back into the board on every update. */
export function sameGraphBounds(a: GraphBounds, b: GraphBounds) {
  return a.every((value, i) => Math.abs(value - b[i]) <= 1e-10 * Math.max(1, Math.abs(value), Math.abs(b[i])));
}

const boardCleanups = new WeakMap<GraphBoard, Set<() => void>>();
const disposedBoards = new WeakSet<GraphBoard>();

/** Release child-owned geometry before JSXGraph destroys its renderer. */
export function registerGraphBoardCleanup(board: GraphBoard, cleanup: () => void): () => void {
  if (disposedBoards.has(board)) { cleanup(); return () => {}; }
  let cleanups = boardCleanups.get(board);
  if (!cleanups) { cleanups = new Set(); boardCleanups.set(board, cleanups); }
  cleanups.add(cleanup);
  return () => { cleanups.delete(cleanup); };
}

export function disposeGraphEngine(engine: GraphEngine) {
  const board = engine.board;
  if (disposedBoards.has(board)) return;
  disposedBoards.add(board);
  const cleanups = boardCleanups.get(board);
  boardCleanups.delete(board);
  try {
    for (const cleanup of [...(cleanups ?? [])].reverse()) cleanup();
  } finally {
    JXG.JSXGraph.freeBoard(board);
  }
}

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
      const w = element.clientWidth, h = element.clientHeight;
      if (w <= 0 || h <= 0) return;
      setSize(previous => previous.w === w && previous.h === h ? previous : { w, h });
      if (owned) {
        const board = owned.board;
        // Native resizeContainer preserves the existing bounding box.
        if (current.current.boardOptions?.resize?.enabled !== false && (board.canvasWidth !== w || board.canvasHeight !== h)) {
          board.resizeContainer(w,h,true);
        }
      } else {
        const initial = current.current;
        owned = createGraphEngine(element, initial.view, refreshTheme(), initial.boardOptions);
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

  const zoomBaseline = useRef<{board:GraphBoard; zoom:NativeZoom} | null>(null);
  useLayoutEffect(() => {
    if (!engine) return;
    const {board} = engine;
    if (zoomBaseline.current && zoomBaseline.current.board !== board) zoomBaseline.current = null;
    if (axis === "both") {
      if (zoomBaseline.current) restrictZoom(board,axis,zoomBaseline.current.zoom);
      zoomBaseline.current = null;
    } else {
      zoomBaseline.current ??= {board,zoom:{...nativeZoom(board)}};
      restrictZoom(board,axis,zoomBaseline.current.zoom);
    }
  }, [engine, axis]);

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

/** Native JSXGraph surface with a React educational tooltip layer. */
export function CartesianGraphBoard({ values, hidden, focused, view, setView, axis, showCoordinates, showEndpoints, tooltipFields, renderTooltip, debugKeepTooltips, interaction, onBoardReady, boardOptions, inspectionReset, controlledViewport }: {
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
  onBoardReady?: GraphBoardReadyHandler;
  boardOptions?: GraphBoardOptions;
  inspectionReset: number;
  controlledViewport?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const host = useRef<HTMLDivElement>(null);
  const { size, board, curves, markers } = useJSXGraphEngine(host, { values, hidden, focused, view, setView, axis, onBoardReady, boardOptions, controlledViewport, showEndpoints });
  const { w, h } = size;
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Set<number>());
  const inspectPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.buttons !== 0 || pointers.current.size || interaction?.hover === false) return;
    if (!board) return;
    const [x,y] = board.getMousePosition(event.nativeEvent);
    setHover(x >= 0 && x <= board.canvasWidth && y >= 0 && y <= board.canvasHeight ? { x,y } : null);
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
  const inspected = inspectGraph(board, curves, markers, interaction?.hover === false ? null : hover, hidden);
  const nearest = dragging ? undefined : nearestGraphHit(inspected, focused);
  const [retained, setRetained] = useState<typeof nearest>();
  useEffect(() => {
    if (debugKeepTooltips && nearest) setRetained(previous => previous?.value === nearest.value && previous.x === nearest.x && previous.y === nearest.y ? previous : nearest);
  }, [debugKeepTooltips, nearest]);
  useEffect(() => { if (!debugKeepTooltips) setRetained(undefined); }, [debugKeepTooltips]);
  useEffect(() => { setHover(null); setRetained(undefined); }, [inspectionReset]);
  const savedCoords = board && debugKeepTooltips && retained && !hidden.includes(retained.value.id) && values.includes(retained.value)
    ? new JXG.Coords(JXG.COORDS_BY_USER,[retained.x,retained.y],board,false).scrCoords : undefined;
  const saved = savedCoords && retained ? { ...retained,sx:savedCoords[1],sy:savedCoords[2] } : undefined;
  const hit = dragging || interaction?.hover === false ? undefined : nearest ?? (saved && saved.sx >= 0 && saved.sx <= w && saved.sy >= 0 && saved.sy <= h ? saved : undefined);
  const hasMarker = !!hit && !!markers && [...markers.values()].some(native => native.markers.some(marker => marker.value.id === hit.value.id && marker.x === hit.x && marker.y === hit.y));
  const cursor = dragging ? "grabbing" : nearest && tooltipFields !== false && (showCoordinates || renderTooltip || tooltipFields === undefined || tooltipFields?.length) ? "none" : boardOptions?.pan?.enabled === false ? "default" : "grab";
  return <div className="cartesian-graph-board-wrap"
    onPointerDownCapture={event => {
      if (event.button !== 0) return;
      pointers.current.add(event.pointerId); setHover(null); setDragging(true);
    }}
    onPointerMoveCapture={inspectPointer}
    onPointerUpCapture={event => { pointers.current.delete(event.pointerId); if (!pointers.current.size) { setDragging(false); inspectPointer(event); } }}
    onPointerLeave={() => setHover(null)}>
    <div id={`cartesian-graph-board-${id}`} ref={host} className="cartesian-graph-board" data-engine="jsxgraph" data-cursor={cursor}
      style={{ touchAction: boardOptions?.pan?.enabled === false && (typeof boardOptions?.zoom === "object" && boardOptions.zoom.pinch === false) ? "auto" : "none" }} />
    {hit && <GraphCurveTooltip hit={hit} coordinatePrecision={interaction?.coordinatePrecision} showPoint={!hasMarker} width={w} height={h} fields={tooltipFields} renderTooltip={renderTooltip} showCoordinates={showCoordinates} />}
  </div>;
}
