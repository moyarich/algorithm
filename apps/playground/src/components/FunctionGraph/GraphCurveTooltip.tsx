import type { CSSProperties } from "react";
import type { GraphTextField } from "./GraphValueText.js";
import { GraphValueText } from "./GraphValueText.js";
import type { inspectGraph } from "./inspectGraph.js";

type Hit = ReturnType<typeof inspectGraph>[number];

export function GraphCurveTooltip({ hit, width, height, fields, showCoordinates }: {
  hit: Hit;
  width: number;
  height: number;
  fields?: readonly GraphTextField[] | false;
  showCoordinates: boolean;
}) {
  if (fields === false) return null;
  const showDetails = !!fields?.length;
  if (!showCoordinates && !showDetails) return null;
  const below = hit.sy < (showDetails ? 120 : 36);
  const center = Math.max(0, Math.min(width, hit.sx));
  const left = Math.max(Math.min(60,width/2), Math.min(width-Math.min(60,width/2),center));
  return <>
    <span aria-hidden="true" className="function-graph-hit-dot" style={{left:hit.sx,top:hit.sy, "--curve-color":hit.value.color} as CSSProperties} />
    <div role="tooltip" className="function-graph-hit-tooltip" data-below={below} style={{
      "--curve-color":hit.value.color,
      left,
      "--arrow-offset": `${hit.sx-left}px`,
      top: below ? Math.min(height,hit.sy+10) : hit.sy-10,
    } as CSSProperties}>
      {showCoordinates && <span className="function-graph-hit-coordinates">{Number(hit.x.toPrecision(5))}, {Number(hit.y.toPrecision(5))}</span>}
      {showDetails && fields && <div className="function-graph-hit-details"><GraphValueText value={hit.value} fields={fields} /></div>}
    </div>
  </>;
}
