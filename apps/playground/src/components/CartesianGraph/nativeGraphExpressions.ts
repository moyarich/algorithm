import type JXG from "jsxgraph";
import type { GraphBoard, GraphEngine } from "./jsxGraphEngine.js";
import type { CompiledGraphValue } from "./graphTypes.js";
import type { GraphBoardTheme } from "./graphBoardTheme.js";
import { graphEndpoints, safeEvaluate } from "./graphGeometry.js";

function createCurve(board: GraphBoard, value: CompiledGraphValue): JXG.Functiongraph {
  const endpoints = graphEndpoints(value);
  // The mathematical function may exclude a finite endpoint. Draw up to it;
  // native endpoint points indicate whether it is open or closed.
  const evaluate = (x: number) => {
    const result = endpoints.find(point => point.x === x)?.y ?? safeEvaluate(value, x);
    return Number.isFinite(result) ? result : NaN;
  };
  const [min,max] = value.domain ?? [];
  // Undefined limits use the native curve's default visible plotting interval.
  const attributes = {
    name: "", withLabel: false, fixed: true, highlight: false,
    strokeColor: value.color, doAdvancedPlot: true, ...value.attributes, visible: false,
  };
  return board.create("functiongraph", [evaluate, Number.isFinite(min) ? min : undefined, Number.isFinite(max) ? max : undefined], attributes as JXG.FunctiongraphAttributes);
}

/** Reconcile only owned elements. Native objects added by consumers are left intact. */
export function reconcileNativeExpressions(engine: GraphEngine, values: readonly CompiledGraphValue[], hidden: readonly string[], focused: string | null, theme: GraphBoardTheme) {
  const { board, curves } = engine;
  const continuous = values.filter(value => !value.integerOnly);
  const desired = new Map(continuous.map(value => [value.id, value]));
  board.suspendUpdate();
  try {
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
        visible: !hidden.includes(value.id),
      });
    }
  } finally {
    board.unsuspendUpdate();
  }
}

