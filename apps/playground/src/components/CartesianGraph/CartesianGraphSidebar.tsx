import { createContext, useContext, useId, useState, type CSSProperties, type ReactNode } from "react";
import { useCartesianGraph, type CartesianGraphContextValue } from "./CartesianGraphContext.js";
import { createPortal } from "react-dom";
import { FunctionSquare } from "lucide-react";
import { GraphSidebarActions, type GraphSidebarActionEntry } from "./GraphSidebarActions.js";
import type { GraphValue, SidebarTooltipRenderer, GraphActionContext } from "./graphTypes.js";
import { GraphValueText, type GraphTextField } from "./GraphValueText.js";

/** Display, tooltip, action and resize options for the expression sidebar. */
export type GraphSidebarConfig = {
  /** Custom header; false hides it. */
  header?: ReactNode | ((graph: CartesianGraphContextValue) => ReactNode);
  /** Replace expression rows with custom content. */
  renderRow?: (value: GraphValue, graph: CartesianGraphContextValue) => ReactNode;
  /** Content rendered below the expression list. */
  footer?: ReactNode | ((graph: CartesianGraphContextValue) => ReactNode);
  /** Ordered fields in each row. @default ["label"] */
  fields?: readonly GraphTextField[];
  /** Ordered tooltip fields. False disables tooltips. @default ["label", "equation", "description", "domain"] */
  tooltipFields?: readonly GraphTextField[] | false;
  /** Replace the default sidebar tooltip with custom React content. */
  renderTooltip?: SidebarTooltipRenderer;
  /** Limit sidebar rows to these expression IDs; other expressions remain plotted. */
  ids?: readonly string[];
  /** Show the curve color indicator. @default true */
  showColor?: boolean;
  /** Show the default visibility action when actions is omitted. @default true */
  showVisibility?: boolean;
  /**
   * Ordered built-in and custom row actions. An explicit array takes precedence
   * over showVisibility. Pass [] to hide all row actions.
   * @default ["visibility"]
   * @example
   * actions: ["visibility", {
   *   id: "remove",
   *   label: "Delete expression",
   *   disabled: ({ canRemove }) => !canRemove,
   *   onClick: ({ remove }) => { remove(); },
   * }]
   */
  actions?: readonly GraphSidebarActionEntry[];
  /** Initial sidebar percentage of available space, clamped to 15–60. @default 30 */
  initialWidth?: number;
  /** Enable the keyboard- and pointer-operated resize divider. @default true */
  resizable?: boolean;
};

const SidebarConfigContext = createContext<GraphSidebarConfig>({});

const defaultSidebarFields = ["label"] as const;
const defaultTooltipFields = ["label", "equation", "description", "domain"] as const;

function SidebarItem({ value, config, visible, onToggle, onHoverCurve, onSelectCurve, onSetVisible, onSetSelected, onRemove, canRemove, graphActions, selected, debugKeepTooltips }: {
  value: GraphValue;
  config: GraphSidebarConfig;
  visible: boolean;
  debugKeepTooltips?: boolean;
  onToggle: () => void;
  onHoverCurve: (id: string | null) => void;
  onSelectCurve: () => void;
  onSetVisible: (visible: boolean) => void;
  onSetSelected: (selected: boolean) => void;
  onRemove: () => boolean;
  canRemove: boolean;
  graphActions: GraphActionContext;
  selected: boolean;
}) {
  const tooltipId = useId();
  const [tooltipTheme, setTooltipTheme] = useState<CSSProperties>({});
  const openTooltip = (element: HTMLButtonElement) => {
    const computed = getComputedStyle(element);
    const tokens = ["--_cg-tooltip-background", "--_cg-tooltip-foreground", "--_cg-tooltip-border", "--_cg-tooltip-radius", "--_cg-tooltip-shadow", "--_cg-muted-foreground", "--_cg-tooltip-z-index"];
    setTooltipTheme(Object.fromEntries(tokens.map(token => [token, computed.getPropertyValue(token)])) as CSSProperties);
    setAnchor(element.getBoundingClientRect());
  };
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const fields = config.fields ?? defaultSidebarFields;
  const tooltipFields = config.tooltipFields ?? defaultTooltipFields;
  const enabled = tooltipFields !== false && (!!config.renderTooltip || tooltipFields.some(field => field !== "description" && field !== "domain" || field === "description" && !!value.description || field === "domain" && !!value.domain));
  const actions = config.actions ?? (config.showVisibility === false ? [] : ["visibility"] as const);
  return <div className="cartesian-graph-expression" data-hidden={!visible} data-selected={selected} style={{ "--_cg-curve-color": value.color } as React.CSSProperties} onMouseEnter={() => onHoverCurve(visible ? value.id : null)} onMouseLeave={() => onHoverCurve(null)}>
    {config.showColor !== false && <span className="cartesian-graph-dot" style={{ background: value.color, opacity: visible ? 1 : 0.25 }} />}
    <button type="button" className="cartesian-graph-button cartesian-graph-fields cartesian-graph-tooltip-trigger"
      aria-label={`Select ${value.label}`}
      aria-pressed={selected}
      aria-disabled={!visible}
      onClick={() => { if (visible) onSelectCurve(); }}
      aria-describedby={anchor && enabled ? tooltipId : undefined}
      onMouseEnter={event => openTooltip(event.currentTarget)}
      onMouseLeave={() => { if (!debugKeepTooltips) setAnchor(null); }}
      onFocus={event => openTooltip(event.currentTarget)}
      onBlur={() => { if (!debugKeepTooltips) setAnchor(null); }}
      onKeyDown={event => { if (event.key === "Escape") setAnchor(null); }}>
      <GraphValueText value={value} fields={fields} />
    </button>
    {actions.length > 0 && <GraphSidebarActions actions={actions} context={{ ...graphActions, value, visible, selected, setVisible: onSetVisible, setSelected: onSetSelected, toggleVisibility: onToggle, toggleSelection: onSelectCurve, canRemove, remove: onRemove }} />}
    {anchor && enabled && createPortal(
      <div id={tooltipId} role="tooltip" className="cartesian-graph-tooltip" style={{
        ...tooltipTheme,
        left: Math.max(8, Math.min(anchor.left, window.innerWidth - Math.min(320, window.innerWidth - 16) - 8)),
        ...(anchor.bottom + 180 < window.innerHeight ? { top: anchor.bottom + 6 } : { bottom: window.innerHeight - anchor.top + 6 }),
      }}>
        {config.renderTooltip ? config.renderTooltip({ value, visible }) : <GraphValueText value={value} fields={tooltipFields} />}
      </div>, document.body)}
  </div>;
}

/** A reusable expression row connected to the nearest graph. */
export function GraphSidebarRow({ id, config }: { id: string; config?: GraphSidebarConfig }) {
  const inherited = useContext(SidebarConfigContext);
  const resolved = { ...inherited, ...config };
  const graph = useCartesianGraph();
  const value = graph.compiledValues.find(value => value.id === id);
  if (!value) return null;
  const visible = !graph.hiddenIds.includes(id);
  const selected = graph.selectedId === id;
  return <SidebarItem key={`${id}:${graph.inspectionReset}`} value={value} config={resolved} visible={visible} selected={selected}
    debugKeepTooltips={graph.debugKeepTooltips} onHoverCurve={graph.setHovered}
    onToggle={() => graph.setVisible(id,!visible)} onSelectCurve={() => graph.setSelected(id,!selected)}
    onSetVisible={next => graph.setVisible(id,next)} onSetSelected={next => graph.setSelected(id,next)}
    onRemove={() => graph.remove(id)} canRemove={graph.canResetValues} graphActions={graph} />;
}

/** Standalone sidebar presentation using the shared graph context. */
export function GraphSidebar({ id, config = {}, children }: { id?: string; config?: GraphSidebarConfig; children?: ReactNode }) {
  const graph = useCartesianGraph();
  const values = graph.compiledValues.filter(value => !config.ids || config.ids.includes(value.id));
  const count = values.filter(value => !graph.hiddenIds.includes(value.id)).length;
  return <SidebarConfigContext.Provider value={config}><aside id={id} className="cartesian-graph-sidebar" aria-label="Graph expressions">
    {config.header !== false && <div className="cartesian-graph-sidebar-header">{config.header === undefined ? <><FunctionSquare size={15} aria-hidden /><span>Expressions</span><small aria-label={`${count} of ${values.length} visible`}>{count}/{values.length}</small></> : typeof config.header === "function" ? config.header(graph) : config.header}</div>}
    <div className="cartesian-graph-sidebar-items">{children ?? values.map(value => config.renderRow ? <div key={value.id}>{config.renderRow(value,graph)}</div> : <GraphSidebarRow key={value.id} id={value.id} config={config} />)}</div>
    {config.footer !== undefined && <div className="cartesian-graph-sidebar-footer">{typeof config.footer === "function" ? config.footer(graph) : config.footer}</div>}
  </aside></SidebarConfigContext.Provider>;
}
