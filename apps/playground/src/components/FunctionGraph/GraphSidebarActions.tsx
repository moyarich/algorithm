import { Eye, EyeOff } from "lucide-react";
import type { ComponentType, MouseEvent, ReactNode } from "react";
import type { GraphValue, GraphActionContext } from "./graphTypes.js";

export type GraphSidebarActionContext = GraphActionContext & {
  value: GraphValue;
  visible: boolean;
  selected: boolean;
  setVisible: (visible: boolean) => void;
  setSelected: (selected: boolean) => void;
  toggleVisibility: () => void;
  toggleSelection: () => void;
  /** Whether the graph consumer accepts expression updates. */
  canRemove: boolean;
  /** Request removal of this expression; returns false if removal is unavailable. */
  remove: () => boolean;
};

type ActionOption<T> = T | ((context: GraphSidebarActionContext) => T);

export type GraphSidebarAction = {
  id: string;
  label: ActionOption<string>;
  icon?: ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>;
  /** Render custom content instead of the icon. */
  render?: (context: GraphSidebarActionContext) => ReactNode;
  onClick: (context: GraphSidebarActionContext, event: MouseEvent<HTMLButtonElement>) => void;
  visible?: ActionOption<boolean>;
  disabled?: ActionOption<boolean>;
  active?: ActionOption<boolean>;
  className?: ActionOption<string>;
};

export type GraphSidebarActionEntry = "visibility" | GraphSidebarAction;

function resolve<T>(option: ActionOption<T> | undefined, context: GraphSidebarActionContext, fallback: T): T {
  return option === undefined ? fallback : typeof option === "function" ? (option as (context: GraphSidebarActionContext) => T)(context) : option;
}

export function GraphSidebarActions({ actions, context }: {
  actions: readonly GraphSidebarActionEntry[];
  context: GraphSidebarActionContext;
}) {
  return <div className="function-graph-sidebar-actions">
    {actions.map(action => {
      if (action === "visibility") {
        const Icon = context.visible ? Eye : EyeOff;
        return <button key="visibility" type="button" className="function-graph-sidebar-action" data-action-id="visibility" aria-label={context.value.label} aria-pressed={context.visible} title={context.visible ? "Hide curve" : "Show curve"} onClick={context.toggleVisibility}><Icon size={16} strokeWidth={1.75} aria-hidden /></button>;
      }
      if (!resolve(action.visible, context, true)) return null;
      const label = resolve(action.label, context, "");
      const active = action.active === undefined ? undefined : resolve(action.active, context, false);
      const Icon = action.icon;
      return <button key={action.id} type="button"
        className={["function-graph-sidebar-action", resolve(action.className, context, "")].filter(Boolean).join(" ")}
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
