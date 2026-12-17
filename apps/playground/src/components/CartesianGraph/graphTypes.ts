import type { ReactNode } from "react";
import type JXG from "jsxgraph";

/**
 * A single mathematical expression and its display metadata.
 *
 * @example
 * { id: "square", label: "Quadratic", expression: "x^2", color: "#2563eb", domain: [1, 5] }
 */
export type GraphValue = {
  /** Stable unique identifier, used for visibility, selection and actions. */
  id: string;
  /** Human-readable name shown in the sidebar and default curve tooltip. */
  label: string;
  /** Optional LaTeX display equation. Does not define the numerical evaluator. */
  equation?: string;
  /**
   * Math.js expression in x. Accepts y= prefixes and inline domain predicates.
   * @example "y = x^2 {x >= 1}"
   */
  expression?: string;
  /** CSS color for the curve, markers and sidebar indicator. */
  color: string;
  /** Optional explanation displayed when the description field is enabled. */
  description?: string;
  /** Custom numerical evaluator. Return NaN for undefined points. */
  evaluate?: (x: number) => number;
  /**
   * Domain as [minimum, maximum]. Omit the maximum for an unbounded upper end.
   * Finite endpoints are closed unless openStart or openEnd is true.
   * @example [1, 10]
   * @example [1]
   */
  domain?: readonly [number, number?];
  /** Native JSXGraph functiongraph attributes. Applied after theme defaults; visibility and domain remain managed by CartesianGraph. */
  attributes?: GraphFunctionAttributes;
  /** Plot only integer inputs as discrete points. @default false */
  integerOnly?: boolean;
  /** Exclude the lower domain endpoint and render it as an open marker. @default false */
  openStart?: boolean;
  /** Exclude the upper domain endpoint and render it as an open marker. @default false */
  openEnd?: boolean;
};

/** Normalized graph value with a numerical evaluator and display equation. */
export type CompiledGraphValue = GraphValue & {
  /** Resolved LaTeX display equation. */
  equation: string;
  /** Evaluate the expression, including inline domain constraints. */
  evaluate: (x: number) => number;
  /** Optional unrestricted evaluator used to locate open endpoints. */
  evaluateEndpoint?: (x: number) => number;
};

/** Cartesian viewport in [left, top, right, bottom] order. */
export type GraphBounds = [left: number, top: number, right: number, bottom: number];
/** Axis restriction for zoom navigation. */
export type GraphAxis = "both" | "x" | "y";

/** Mathematical point and expression passed to a custom curve tooltip. */
export type CurveTooltipContext = {
  /** The curve at the inspected point. */
  value: CompiledGraphValue;
  /** Mathematical x coordinate, not a pixel offset. */
  x: number;
  /** Mathematical y coordinate, not a pixel offset. */
  y: number;
};
/** Expression and current visibility passed to a sidebar tooltip. */
export type SidebarTooltipContext = {
  /** Expression represented by the sidebar row. */
  value: GraphValue;
  /** Whether the expression is plotted. */
  visible: boolean;
};
/** Render custom curve tooltip content; return null, undefined or false to suppress it. */
export type CurveTooltipRenderer = (context: CurveTooltipContext) => ReactNode;
/** Render custom sidebar tooltip content. */
export type SidebarTooltipRenderer = (context: SidebarTooltipContext) => ReactNode;

/**
 * Reset categories. Omitted or empty options reset everything.
 * Otherwise only flags explicitly set to true are applied.
 *
 * @example
 * reset({ view: true })
 * @example
 * reset({ values: true, visibility: true })
 */
export type GraphResetOptions = {
  /** Restore the viewport to the bounds prop. */
  view?: boolean;
  /** Restore initialValues or the first mounted list. Requires onValuesChange. */
  values?: boolean;
  /** Show every expression. */
  visibility?: boolean;
  /** Clear persistent selection, hover and inspection tooltips. */
  selection?: boolean;
  /** Restore the configured initial sidebar size. */
  sidebar?: boolean;
  /** Restore zoom on both axes. */
  axis?: boolean;
  /** Exit expanded fullscreen layout. */
  fullscreen?: boolean;
};

/** Graph-wide operations shared by custom actions. */
export type GraphActionContext = {
  /** True when onValuesChange is supplied, enabling expression restoration. */
  canResetValues: boolean;
  /**
   * Reset graph state. Call reset() or reset({}) for a full reset.
   * Only true flags are applied when a nonempty options object is supplied.
   * Expression restoration is skipped in read-only graphs.
   * @example reset()
   * @example reset({ view: true, axis: true })
   */
  reset: (options?: GraphResetOptions) => void;
};

/** Pointer and inspection policies. Wheel zoom can be disabled in scrolling pages. */
export type GraphInteractionConfig = {
  /** Allow pointer dragging. @default true */
  pan?: boolean;
  /** Allow wheel zoom. @default true */
  wheelZoom?: boolean;
  /** Allow touch pinch zoom. @default true */
  pinchZoom?: boolean;
  /** Inspect curves under the pointer. @default true */
  hover?: boolean;
  /** Allow persistent sidebar selection. @default true */
  selection?: boolean;
  /** Hit distance in CSS pixels. @default 9 */
  hitTolerance?: number;
  /** Significant digits in coordinate labels (1–15). @default 5 */
  coordinatePrecision?: number;
};

/** Per-axis presentation. */
export type GraphAxisConfig = {
  visible?: boolean;
  showTicks?: boolean;
  label?: string;
  /** Native JSXGraph axis attributes, including nested ticks and label options. */
  attributes?: GraphAxisAttributes;
};
export type GraphAxesConfig = { x?: GraphAxisConfig; y?: GraphAxisConfig };
export type GraphGridConfig = { visible?: boolean; /** Native JSXGraph grid attributes. */ attributes?: GraphGridAttributes };
/** Override the built-in mathematical compiler. */
export type GraphCompiler = (value: GraphValue) => CompiledGraphValue;

/** Native JSXGraph option types with an escape hatch for attributes missing in upstream declarations. */
export type GraphNativeAttributes<T> = Partial<T> & Record<string, unknown>;
/** Native board options. Viewport, managed axes/grid and resize lifecycle remain owned by CartesianGraph. */
export type GraphBoardOptions = GraphNativeAttributes<Omit<JXG.BoardAttributes, "boundingbox" | "boundingBox" | "axis" | "grid" | "resize" | "keepAspectRatio" | "keepaspectratio" | "renderer">>;
export type GraphAxisAttributes = GraphNativeAttributes<Omit<JXG.AxisAttributes, "ticks" | "label">> & {
  ticks?: GraphNativeAttributes<JXG.TicksOptions>;
  label?: GraphNativeAttributes<JXG.LabelOptions>;
};
export type GraphGridAttributes = GraphNativeAttributes<JXG.GridAttributes>;
export type GraphFunctionAttributes = GraphNativeAttributes<JXG.FunctiongraphAttributes>;
