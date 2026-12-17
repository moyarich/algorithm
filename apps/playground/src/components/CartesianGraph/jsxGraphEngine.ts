import JXG from "jsxgraph";
import type { CompiledGraphValue, GraphAxis, GraphBounds, GraphBoardOptions } from "./graphTypes.js";
import type { GraphBoardTheme } from "./graphBoardTheme.js";
import { reconcileNativeMarkers, type NativeMarker } from "./nativeGraphMarkers.js";
import { graphEndpoints, safeEvaluate } from "./graphGeometry.js";
import { isGraphBounds } from "./graphViewport.js";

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

export function navigationOptions(axis: GraphAxis, options?: GraphBoardOptions) {
  const zoom = typeof options?.zoom === "object" ? options.zoom : {};
  return {
    pan: { enabled: true, needShift: false, needTwoFingers: false, ...options?.pan },
    zoom: { enabled: options?.zoom !== false, wheel: true, needShift: false, factorX: 1.25, factorY: 1.25, pinch: true, pinchHorizontal: false, pinchVertical: false, ...zoom,
      ...(axis === "both" ? {} : { factorX: axis === "y" ? 1 : zoom.factorX ?? 1.25, factorY: axis === "x" ? 1 : zoom.factorY ?? 1.25,
        pinch: false, pinchHorizontal: axis === "x" && zoom.pinch !== false, pinchVertical: axis === "y" && zoom.pinch !== false }) },
  };
}

/** Native zoom uses the board's configured factors, limits and aspect ratio. An
 * explicit factor is a temporary override for custom React actions. */
export function zoomNativeBoard(board: GraphBoard, factor: number | undefined, axis: GraphAxis, out = false) {
  if (factor !== undefined && (!Number.isFinite(factor) || factor <= 0 || factor === 1)) return;
  // JSXGraph stores option keys in lowercase internally.
  const zoom = board.attr.zoom as unknown as { factorx: number; factory: number };
  const oldX = zoom.factorx, oldY = zoom.factory;
  const magnitude = factor === undefined ? undefined : Math.max(factor,1/factor);
  try {
    zoom.factorx = axis === "y" ? 1 : magnitude ?? oldX;
    zoom.factory = axis === "x" ? 1 : magnitude ?? oldY;
    if (out || (factor !== undefined && factor > 1)) board.zoomOut();
    else board.zoomIn();
  } finally {
    zoom.factorx = oldX;
    zoom.factory = oldY;
  }
}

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
  return { ...defaults, ...common, ...native, label: { ...defaults.label, ...common?.label, ...native?.label }, ticks: { ...defaults.ticks, ...common?.ticks, ...native?.ticks, label: { ...defaults.ticks.label, ...common?.ticks?.label, ...native?.ticks?.label } } } as ReturnTypeAxis;
}

type ReturnTypeAxis = JXG.AxisAttributes & { firstArrow: boolean; highlight: boolean; ticks: JXG.TicksOptions & JXG.TicksAttributes };

function gridAttributes(theme: GraphBoardTheme, grid?: GraphBoardOptions["grid"]) {
  return { visible: true, highlight: false, fixed: true, majorStep: "auto", minorElements: 0, ...(typeof grid === "object" ? grid : {}),
    major: { face: "line", strokeColor: theme.gridColor, strokeOpacity: theme.gridOpacity, strokeWidth: theme.gridWidth, drawZero: false, ...(typeof grid === "object" && "major" in grid ? grid.major as Record<string,unknown> : {}) } };
}

/** Create a single native rendering surface; the React shell owns layout and actions. */
export function createGraphEngine(host: HTMLDivElement, view: GraphBounds, theme: GraphBoardTheme, axis: GraphAxis = "both", options?: GraphBoardOptions): GraphEngine {
  // JSXGraph initializes its own default axes and grid, including their dependencies.
  const { boundingBox: _alias, boundingbox: _initial, ...native } = options ?? {};
  const board = JXG.JSXGraph.initBoard(host, {
    renderer: "svg", axis: true, keepAspectRatio: false,
    showNavigation: false, showCopyright: false, showInfobox: false,
    showFullscreen: false, showScreenshot: false,
    ...native,
    boundingbox: [...view],
    defaultAxes: { x: axisAttributes(theme, options?.defaultAxes?.x, typeof options?.axis === 'object' ? options.axis : undefined), y: axisAttributes(theme, options?.defaultAxes?.y, typeof options?.axis === 'object' ? options.axis : undefined) },
    grid: options?.grid === false ? false : gridAttributes(theme,options?.grid),
    resize: { enabled: false, throttle: 0 },
    ...navigationOptions(axis,options),
  } as Partial<JXG.BoardAttributes>);
  return { board, curves: new Map(), markers: new Map(), defaultGrids: [...board.grids] as JXG.Grid[] };
}

function domainInView(value: CompiledGraphValue, view: GraphBounds): [number, number] | null {
  const left = Math.max(view[0], value.domain?.[0] ?? view[0]);
  const right = Math.min(view[2], value.domain?.[1] ?? view[2]);
  return Number.isFinite(left) && Number.isFinite(right) && left < right ? [left, right] : null;
}

function createCurve(board: GraphBoard, value: CompiledGraphValue): JXG.Functiongraph {
  const endpoints = graphEndpoints(value);
  // The mathematical function may exclude a finite endpoint. Draw up to it;
  // the independent React endpoint layer marks whether it is open or closed.
  const evaluate = (x: number) => {
    const result = endpoints.find(point => point.x === x)?.y ?? safeEvaluate(value, x);
    return Number.isFinite(result) ? result : NaN;
  };
  const range = () => domainInView(value, board.getBoundingBox()) ?? [0, 0];
  const attributes = {
    name: "", withLabel: false, fixed: true, highlight: false,
    strokeColor: value.color, doAdvancedPlot: true, ...value.attributes, visible: false,
  };
  return board.create("functiongraph", [evaluate, () => range()[0], () => range()[1]], attributes as JXG.FunctiongraphAttributes);
}

/** Reconcile only owned elements. Native objects added by consumers are left intact. */
export function updateGraphEngine(engine: GraphEngine, values: readonly CompiledGraphValue[], hidden: readonly string[], focused: string | null, view: GraphBounds, theme: GraphBoardTheme, options?: GraphBoardOptions, showEndpoints = true) {
  const { board, curves } = engine;
  const continuous = values.filter(value => !value.integerOnly);
  const desired = new Map(continuous.map(value => [value.id, value]));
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

    for (const [id, managed] of curves) {
      if (desired.get(id) !== managed.source) {
        board.removeObject(managed.element);
        curves.delete(id);
      }
    }
    const activeFocus = focused !== null && values.some(value => value.id === focused && !hidden.includes(value.id));
    for (const value of continuous) {
      let managed = curves.get(value.id);
      if (!managed) {
        managed = { source: value, element: createCurve(board, value) };
        curves.set(value.id, managed);
      }
      managed.element.setAttribute({
        strokeColor: value.color,
        strokeWidth: value.id === focused ? theme.selectedCurveWidth : theme.curveWidth,
        strokeOpacity: activeFocus && value.id !== focused ? theme.dimmedOpacity : 1,
        layer: value.id === focused ? 8 : 5,
        ...value.attributes,
        visible: !hidden.includes(value.id) && domainInView(value, view) !== null,
      });
    }
    reconcileNativeMarkers(board,engine.markers,values,hidden,focused,board.getBoundingBox(),showEndpoints,theme);
  } finally {
    board.unsuspendUpdate();
  }
}

/** Avoid feeding native floating-point roundoff back into the board on every update. */
export function sameGraphBounds(a: GraphBounds, b: GraphBounds) {
  return a.every((value, i) => Math.abs(value - b[i]) <= 1e-10 * Math.max(1, Math.abs(value), Math.abs(b[i])));
}

export function resizeGraphEngine(engine: GraphEngine, size: { w: number; h: number }, view: GraphBounds) {
  if (!isGraphBounds(view) || size.w <= 0 || size.h <= 0) return;
  const { board } = engine;
  if (Math.abs(board.canvasWidth - size.w) > .01 || Math.abs(board.canvasHeight - size.h) > .01) {
    board.resizeContainer(size.w, size.h, true, true);
    board.setBoundingBox(view, board.keepaspectratio, "keep");
  } else if (!sameGraphBounds(board.getBoundingBox(), view)) {
    board.setBoundingBox(view, board.keepaspectratio, "update");
  }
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
