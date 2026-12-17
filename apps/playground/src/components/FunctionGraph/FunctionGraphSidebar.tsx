import { useEffect, useId, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { FunctionSquare } from "lucide-react";
import { GraphSidebarActions, type GraphSidebarActionEntry } from "./GraphSidebarActions.js";
import type { GraphValue, SidebarTooltipRenderer, GraphActionContext } from "./graphTypes.js";
import { GraphValueText, type GraphTextField } from "./GraphValueText.js";

export type GraphSidebarConfig = {
  /** Fields displayed in each row, in order. Defaults to the concise label. */
  fields?: readonly GraphTextField[];
  /** Rich tooltip fields, in order. False disables tooltips. */
  tooltipFields?: readonly GraphTextField[] | false;
  /** Replaces the default tooltip fields with custom React content. */
  renderTooltip?: SidebarTooltipRenderer;
  ids?: readonly string[];
  showColor?: boolean;
  showVisibility?: boolean;
  /** Ordered actions. Omit for default visibility; [] hides all actions. */
  actions?: readonly GraphSidebarActionEntry[];
  /** Initial sidebar size as a percentage of available space (15–60). */
  initialWidth?: number;
  resizable?: boolean;
};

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
    const tokens = ["--_fg-tooltip-background", "--_fg-tooltip-foreground", "--_fg-tooltip-border", "--_fg-tooltip-radius", "--_fg-tooltip-shadow", "--_fg-muted-foreground"];
    setTooltipTheme(Object.fromEntries(tokens.map(token => [token, computed.getPropertyValue(token)])) as CSSProperties);
    setAnchor(element.getBoundingClientRect());
  };
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (!debugKeepTooltips) return;
    const clear = (event: KeyboardEvent) => { if (event.key === "Escape") setAnchor(null); };
    window.addEventListener("keydown", clear);
    return () => window.removeEventListener("keydown", clear);
  }, [debugKeepTooltips]);
  const fields = config.fields ?? defaultSidebarFields;
  const tooltipFields = config.tooltipFields ?? defaultTooltipFields;
  const enabled = tooltipFields !== false && (!!config.renderTooltip || tooltipFields.some(field => field !== "description" && field !== "domain" || field === "description" && !!value.description || field === "domain" && !!value.domain));
  const actions = config.actions ?? (config.showVisibility === false ? [] : ["visibility"] as const);
  return <div className="function-graph-expression" data-hidden={!visible} data-selected={selected} style={{ "--_fg-curve-color": value.color } as React.CSSProperties} onMouseEnter={() => onHoverCurve(visible ? value.id : null)} onMouseLeave={() => onHoverCurve(null)}>
    {config.showColor !== false && <span className="function-graph-dot" style={{ background: value.color, opacity: visible ? 1 : 0.25 }} />}
    <button type="button" className="function-graph-fields function-graph-tooltip-trigger"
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
      <div id={tooltipId} role="tooltip" className="function-graph-tooltip" style={{
        ...tooltipTheme,
        left: Math.max(8, Math.min(anchor.left, window.innerWidth - Math.min(320, window.innerWidth - 16) - 8)),
        ...(anchor.bottom + 180 < window.innerHeight ? { top: anchor.bottom + 6 } : { bottom: window.innerHeight - anchor.top + 6 }),
      }}>
        {config.renderTooltip ? config.renderTooltip({ value, visible }) : <GraphValueText value={value} fields={tooltipFields} />}
      </div>, document.body)}
  </div>;
}

export function FunctionGraphSidebar({ id, values, config, hidden, onToggle, onHoverCurve, onSelectCurve, onSetVisible, onSetSelected, onRemove, canRemove, graphActions, selected, debugKeepTooltips }: {
  id: string;
  values: readonly GraphValue[];
  config: GraphSidebarConfig;
  debugKeepTooltips?: boolean;
  hidden: readonly string[];
  onToggle: (id: string) => void;
  onHoverCurve: (id: string | null) => void;
  onSelectCurve: (id: string) => void;
  onSetVisible: (id: string, visible: boolean) => void;
  onSetSelected: (id: string, selected: boolean) => void;
  onRemove: (id: string) => boolean;
  canRemove: boolean;
  graphActions: GraphActionContext;
  inspectionReset: number;
  selected: string | null;
}) {
  return <aside id={id} className="function-graph-sidebar" aria-label="Graph expressions">
    <div className="function-graph-sidebar-header"><FunctionSquare size={15} aria-hidden="true" /><span>Expressions</span><small aria-label={`${values.filter(value => !hidden.includes(value.id)).length} of ${values.length} visible`}>{values.filter(value => !hidden.includes(value.id)).length}/{values.length}</small></div>
    <div className="function-graph-sidebar-items">{values.map(value => <SidebarItem key={`${value.id}:${inspectionReset}`} value={value} config={config} debugKeepTooltips={debugKeepTooltips} visible={!hidden.includes(value.id)} onToggle={() => onToggle(value.id)} selected={selected === value.id} onHoverCurve={onHoverCurve} onSelectCurve={() => onSelectCurve(value.id)} onSetVisible={visible => onSetVisible(value.id, visible)} onSetSelected={selected => onSetSelected(value.id, selected)} graphActions={graphActions} canRemove={canRemove} onRemove={() => onRemove(value.id)} />)}</div>
  </aside>;
}
