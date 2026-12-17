import { useEffect, useRef, useState, type RefObject } from "react";
import { clampSidebar } from "./graphViewport.js";

export function useGraphSidebarResize(container: RefObject<HTMLDivElement | null>, initialWidth = 30) {
  const [sidebarSize, setSidebarSize] = useState(() => clampSidebar(initialWidth));
  const [stacked, setStacked] = useState(false);
  const resizeDrag = useRef<{ position: number; size: number; extent: number; stacked: boolean } | null>(null);
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const update = () => setStacked(node.clientWidth <= 520);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [container]);

  return { sidebarSize, setSidebarSize, stacked, resizeDrag };
}
