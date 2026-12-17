import { Eye, EyeOff } from "lucide-react";
import type { ComponentType, MouseEvent, ReactNode } from "react";
import type { GraphValue, GraphActionContext } from "./graphTypes.js";

/** Expression-specific and graph-wide operations available to sidebar actions. */
export type GraphSidebarActionContext = GraphActionContext & {
  /** Expression represented by this row. */
  value: GraphValue;
  /** Whether this expression is currently plotted. */
  visible: boolean;
  /** Whether this expression is persistently selected, independent of hover. */
  selected: boolean;
  /** Show or hide this curve without deleting it. Hiding clears its selection. */
  setVisible: (visible: boolean) => void;
  /** Select or deselect this expression. Hidden expressions cannot be selected. */
  setSelected: (selected: boolean) => void;
  /** Toggle whether this expression is plotted. */
  toggleVisibility: () => void;
  /** Toggle persistent selection without changing visibility. */
  toggleSelection: () => void;
  /** True when onValuesChange is supplied. */
  canRemove: boolean;
  /**
   * Request deletion through onValuesChange. Returns true if a request was sent,
   * not necessarily accepted. Returns false for a read-only or missing expression.
   * @example onClick: ({ remove }) => { remove(); }
   */
  remove: () => boolean;
};

/** A static option or a value derived from the current row context. */
type ActionOption<T> = T | ((context: GraphSidebarActionContext) => T);

/**
 * Custom action rendered as a button in each expression row.
 *
 * @example
 * {
 *   id: "pin",
 *   label: ({ selected }) => selected ? "Unpin" : "Pin",
 *   active: ({ selected }) => selected,
 *   disabled: ({ visible }) => !visible,
 *   onClick: ({ toggleSelection }) => toggleSelection(),
 * }
 */
export type GraphSidebarAction = {
  /** Unique action ID within the array. Also exposed as data-action-id for CSS. */
  id: string;
  /** Accessible button name and native hover title. May depend on row state. */
  label: ActionOption<string>;
  /** Icon component, such as a Lucide icon. Ignored when render is provided. */
  icon?: ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>;
  /** Render custom non-interactive button content instead of the icon or label. */
  render?: (context: GraphSidebarActionContext) => ReactNode;
  /** Called on activation with the current row context and React mouse event. */
  onClick: (context: GraphSidebarActionContext, event: MouseEvent<HTMLButtonElement>) => void;
  /** Whether to render this action for the current row. @default true */
  visible?: ActionOption<boolean>;
  /** Whether the button is disabled. @default false */
  disabled?: ActionOption<boolean>;
  /** Optional toggle state, reflected by aria-pressed and active styling. */
  active?: ActionOption<boolean>;
  /** Additional CSS class names, optionally derived from row state. */
  className?: ActionOption<string>;
};

/** Built-in visibility toggle or a custom action definition. */
export type GraphSidebarActionEntry = "default" | "visibility" | GraphSidebarAction;

function resolve<T>(option: ActionOption<T> | undefined, context: GraphSidebarActionContext, fallback: T): T {
  return option === undefined ? fallback : typeof option === "function" ? (option as (context: GraphSidebarActionContext) => T)(context) : option;
}

export function GraphSidebarActions({ actions, context }: {
  actions: readonly GraphSidebarActionEntry[];
  context: GraphSidebarActionContext;
}) {
  const entries = actions.flatMap(action => action === "default" ? ["visibility" as const] : [action]);
  const seen = new Set<string>();
  return <div className="cartesian-graph-sidebar-actions">
    {entries.map(action => {
      const id = typeof action === "string" ? action : action.id;
      if (seen.has(id)) return null;
      seen.add(id);
      if (action === "visibility") {
        const Icon = context.visible ? Eye : EyeOff;
        return <button key="visibility" type="button" className="cartesian-graph-button cartesian-graph-sidebar-action" data-action-id="visibility" aria-label={context.value.label} aria-pressed={context.visible} title={context.visible ? "Hide curve" : "Show curve"} onClick={context.toggleVisibility}><Icon size={16} strokeWidth={1.75} aria-hidden /></button>;
      }
      if (!resolve(action.visible, context, true)) return null;
      const label = resolve(action.label, context, "");
      const active = action.active === undefined ? undefined : resolve(action.active, context, false);
      const Icon = action.icon;
      return <button key={action.id} type="button"
        className={["cartesian-graph-button cartesian-graph-sidebar-action", resolve(action.className, context, "")].filter(Boolean).join(" ")}
        data-action-id={action.id}
        aria-label={label}
        title={label}
        aria-pressed={active}
        disabled={resolve(action.disabled, context, false)}
        onClick={event => action.onClick(context, event)}>
        {action.render ? action.render(context) : Icon ? <Icon size={16} strokeWidth={1.75} aria-hidden /> : label}
      </button>;
    })}
  </div>;
}
