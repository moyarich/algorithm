import type { ReactNode } from "react";

export type GraphValue = {
  id: string;
  label: string;
  /** LaTeX expression displayed in the sidebar. */
  equation?: string;
  expression?: string;
  color: string;
  description?: string;
  evaluate?: (x: number) => number;
  domain?: readonly [number, number?];
  /** If true, only integer input values are plotted. */
  integerOnly?: boolean;
  openStart?: boolean;
  openEnd?: boolean;
};

export type CompiledGraphValue = GraphValue & { equation: string; evaluate: (x: number) => number; evaluateEndpoint?: (x: number) => number };

export type GraphBounds = [number, number, number, number];
export type GraphAxis = "both" | "x" | "y";

export type CurveTooltipContext = { value: CompiledGraphValue; x: number; y: number };
export type SidebarTooltipContext = { value: GraphValue; visible: boolean };
export type CurveTooltipRenderer = (context: CurveTooltipContext) => ReactNode;
export type SidebarTooltipRenderer = (context: SidebarTooltipContext) => ReactNode;

/** Omitted or empty options reset every category. Otherwise only true flags reset. */
export type GraphResetOptions = {
  view?: boolean;
  values?: boolean;
  visibility?: boolean;
  selection?: boolean;
  sidebar?: boolean;
  axis?: boolean;
  fullscreen?: boolean;
};

export type GraphActionContext = {
  /** Whether controlled expressions can be restored. */
  canResetValues: boolean;
  reset: (options?: GraphResetOptions) => void;
};
