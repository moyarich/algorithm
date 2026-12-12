import { afterEach } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";

let root: Root | undefined;
let container: HTMLDivElement | undefined;
export function render(node: ReactNode) {
  if (!container) {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  }
  flushSync(() => root!.render(node));
  return container;
}
afterEach(() => {
  root?.unmount();
  container?.remove();
  root = undefined;
  container = undefined;
});
