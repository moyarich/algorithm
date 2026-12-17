import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { CurveTooltipRenderer } from "./graphTypes.js";
import type { GraphTextField } from "./GraphValueText.js";
import { GraphValueText } from "./GraphValueText.js";
import type { inspectGraph } from "./inspectGraph.js";

type Hit = ReturnType<typeof inspectGraph>[number];

export function GraphCurveTooltip({ hit, width, height, fields, showCoordinates, renderTooltip, showPoint = true, coordinatePrecision = 5 }: {
  hit: Hit;
  width: number;
  height: number;
  fields?: readonly GraphTextField[] | false;
  showCoordinates: boolean;
  showPoint?: boolean;
  coordinatePrecision?: number;
  renderTooltip?: CurveTooltipRenderer;
}) {
  const precision = Number.isFinite(coordinatePrecision) ? Math.max(1, Math.min(15, Math.trunc(coordinatePrecision))) : 5;
  const tooltip = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState({width: 120, height: 28});
  const displayFields = fields === false ? [] : fields ?? ["label"] as const;
  const showDetails = displayFields.length > 0;
  const custom = fields !== false && renderTooltip ? renderTooltip({ value: hit.value, x: hit.x, y: hit.y }) : undefined;
  const enabled = fields !== false && (renderTooltip ? custom !== null && custom !== undefined && custom !== false : showCoordinates || showDetails);
  useLayoutEffect(() => {
    const node = tooltip.current;
    if (!node || !enabled) return;
    const update = () => {
      const rect = node.getBoundingClientRect();
      setMeasured(previous => previous.width === rect.width && previous.height === rect.height ? previous : {width: rect.width, height: rect.height});
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);
  if (!enabled) return null;
  const below = hit.sy < measured.height + 16 && height - hit.sy > hit.sy;
  const half = Math.min(width / 2, measured.width / 2 + 6);
  const left = Math.max(half, Math.min(width - half, hit.sx));
  const top = below
    ? Math.max(0, Math.min(height - measured.height - 4, hit.sy + 10))
    : Math.min(height, Math.max(measured.height + 4, hit.sy - 10));
  return <>
    {showPoint && <span aria-hidden="true" className="cartesian-graph-coordinate-point" style={{left:hit.sx,top:hit.sy, "--_cg-curve-color":hit.value.color} as CSSProperties} />}
    <div ref={tooltip} role="tooltip" className="cartesian-graph-hit-tooltip" data-curve-id={hit.value.id} data-custom={!!renderTooltip} data-below={below} style={{
      "--_cg-curve-color":hit.value.color,
      left,
      "--_cg-arrow-offset": `${hit.sx-left}px`,
      top,
    } as CSSProperties}>
      {renderTooltip ? custom : <>
      {showDetails && <div className="cartesian-graph-hit-details"><GraphValueText value={hit.value} fields={displayFields} /></div>}
      {showCoordinates && <span className="cartesian-graph-hit-coordinates">({Number(hit.x.toPrecision(precision))}, {Number(hit.y.toPrecision(precision))})</span>}
      </>}
    </div>
  </>;
}
