import JXG from "jsxgraph";
import type { CompiledGraphValue, GraphAxesConfig, GraphAxis, GraphBounds, GraphGridConfig, GraphInteractionConfig } from "./graphTypes.js";
import type { GraphBoardTheme } from "./graphBoardTheme.js";
import { graphEndpoints, safeEvaluate } from "./graphGeometry.js";
import { isGraphBounds } from "./graphViewport.js";

/** Native JSXGraph board. Use this only for functionality not exposed by CartesianGraph. */
export type GraphBoard = JXG.Board;
/** Called when a board is ready. Optionally return a cleanup function for native objects/listeners. */
export type GraphBoardReadyHandler = (board: GraphBoard) => void | (() => void);

type ManagedCurve = { source: CompiledGraphValue; element: JXG.Functiongraph };
export type GraphEngine = {
  board: GraphBoard;
  xAxis: JXG.Axis;
  yAxis: JXG.Axis;
  grid: JXG.Grid;
  curves: Map<string, ManagedCurve>;
};

export function navigationOptions(axis: GraphAxis, interaction?: GraphInteractionConfig) {
  const pinch = interaction?.pinchZoom !== false;
  return {
    pan: { enabled: interaction?.pan !== false, needShift: false, needTwoFingers: false },
    zoom: {
      enabled: interaction?.wheelZoom !== false || pinch,
      wheel: interaction?.wheelZoom !== false,
      needShift: false,
      factorX: axis === "y" ? 1 : 1.25,
      factorY: axis === "x" ? 1 : 1.25,
      pinch: pinch && axis === "both",
      pinchHorizontal: pinch && axis === "x",
      pinchVertical: pinch && axis === "y",
    },
  };
}

function axisAttributes(theme: GraphBoardTheme, config?: GraphAxesConfig["x"]): JXG.AxisAttributes & { firstArrow: boolean; highlight: boolean; ticks: JXG.TicksOptions & JXG.TicksAttributes } {
  return {
    name: config?.label ?? "",
    withLabel: !!config?.label,
    visible: config?.visible !== false,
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
      visible: config?.showTicks !== false,
      drawLabels: config?.showTicks !== false,
      drawZero: false,
      insertTicks: true,
      minorTicks: 0,
      minTicksDistance: theme.tickDistance,
      majorHeight: 4,
      strokeColor: theme.tickColor,
      strokeOpacity: theme.tickOpacity,
      label: { display: "internal" as const, fontSize: theme.tickFontSize, strokeColor: theme.tickColor, highlight: false },
    },
  };
}

/** Create a single native rendering surface; the React shell owns layout and actions. */
export function createGraphEngine(host: HTMLDivElement, view: GraphBounds, theme: GraphBoardTheme, axes?: GraphAxesConfig, grid?: GraphGridConfig, axis: GraphAxis = "both", interaction?: GraphInteractionConfig): GraphEngine {
  const board = JXG.JSXGraph.initBoard(host, {
    boundingbox: view,
    renderer: "svg",
    axis: false,
    grid: false,
    keepAspectRatio: false,
    showNavigation: false,
    showCopyright: false,
    showInfobox: false,
    showFullscreen: false,
    showScreenshot: false,
    resize: { enabled: false, throttle: 0 },
    ...navigationOptions(axis, interaction),
  });
  try {
    board.suspendUpdate();
    const xAxis = board.create("axis", [[0, 0], [1, 0]], axisAttributes(theme, axes?.x));
    const yAxis = board.create("axis", [[0, 0], [0, 1]], axisAttributes(theme, axes?.y));
    const gridAttributes = {
      visible: grid?.visible !== false,
      highlight: false,
      fixed: true,
      majorStep: "auto",
      minorElements: 0,
      major: { face: "line", strokeColor: theme.gridColor, strokeOpacity: theme.gridOpacity, strokeWidth: theme.gridWidth, drawZero: false },
    };
    const gridElement = board.create("grid", [xAxis, yAxis], gridAttributes as JXG.GridAttributes);
    board.unsuspendUpdate();
    return { board, xAxis, yAxis, grid: gridElement, curves: new Map() };
  } catch (error) {
    JXG.JSXGraph.freeBoard(board);
    throw error;
  }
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
    strokeColor: value.color, doAdvancedPlot: true, visible: false,
  };
  return board.create("functiongraph", [evaluate, () => range()[0], () => range()[1]], attributes as JXG.FunctiongraphAttributes);
}

/** Reconcile only owned elements. Native objects added by consumers are left intact. */
export function updateGraphEngine(engine: GraphEngine, values: readonly CompiledGraphValue[], hidden: readonly string[], focused: string | null, view: GraphBounds, theme: GraphBoardTheme, axes?: GraphAxesConfig, grid?: GraphGridConfig) {
  const { board, curves, xAxis, yAxis } = engine;
  const continuous = values.filter(value => !value.integerOnly);
  const desired = new Map(continuous.map(value => [value.id, value]));
  board.suspendUpdate();
  try {
    xAxis.setAttribute(axisAttributes(theme, axes?.x));
    yAxis.setAttribute(axisAttributes(theme, axes?.y));
    xAxis.defaultTicks.setAttribute(axisAttributes(theme, axes?.x).ticks);
    yAxis.defaultTicks.setAttribute(axisAttributes(theme, axes?.y).ticks);
    engine.grid.setAttribute({
      visible: grid?.visible !== false,
      strokeColor: theme.gridColor,
      strokeOpacity: theme.gridOpacity,
      strokeWidth: theme.gridWidth,
    });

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
        visible: !hidden.includes(value.id) && domainInView(value, view) !== null,
        strokeColor: value.color,
        strokeWidth: value.id === focused ? theme.selectedCurveWidth : theme.curveWidth,
        strokeOpacity: activeFocus && value.id !== focused ? theme.dimmedOpacity : 1,
        layer: value.id === focused ? 8 : 5,
      });
    }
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
    board.setBoundingBox(view, false, "keep");
  } else if (!sameGraphBounds(board.getBoundingBox(), view)) {
    board.setBoundingBox(view, false, "update");
  }
}

export function disposeGraphEngine(engine: GraphEngine) {
  JXG.JSXGraph.freeBoard(engine.board);
}
