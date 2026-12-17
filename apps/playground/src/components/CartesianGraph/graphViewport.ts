import type { GraphBounds } from "./graphTypes.js";

export function zoomBounds(view: GraphBounds, factor: number, axis: "both" | "x" | "y", fx = .5, fy = .5): GraphBounds {
  const [l,t,r,b] = view;
  const x = l + (r-l)*fx, y = t - (t-b)*fy;
  const sx = axis === "y" ? 1 : factor, sy = axis === "x" ? 1 : factor;
  if ((r-l)*sx < 1e-8 || (t-b)*sy < 1e-8 || (r-l)*sx > 1e12 || (t-b)*sy > 1e12) return view;
  return [x+(l-x)*sx,y+(t-y)*sy,x+(r-x)*sx,y+(b-y)*sy];
}

export function tickStep(range: number, pixels: number) {
  const raw = range / Math.max(2,pixels/65);
  const base = 10 ** Math.floor(Math.log10(raw));
  return ([1,2,5,10].find(n => n*base >= raw) ?? 10)*base;
}

export const clampSidebar = (size: number) => Math.min(60, Math.max(15, Number.isFinite(size) ? size : 30));

export const defaultBounds: [number, number, number, number] = [-4, 24, 24, -6];


export function graphTransform([l,t,r,b]: GraphBounds, {w,h}: {w:number;h:number}) {
  return {
    px: (x:number) => (x-l)*w/(r-l),
    py: (y:number) => (t-y)*h/(t-b),
    x: (px:number) => l+px*(r-l)/w,
    y: (py:number) => t-py*(t-b)/h,
  };
}

/** Reject non-finite, reversed, degenerate or numerically unusable coordinate ranges. */
export function isGraphBounds(bounds: GraphBounds): boolean {
  const [left, top, right, bottom] = bounds;
  const width = right - left, height = top - bottom;
  return bounds.every(Number.isFinite) && Number.isFinite(width) && Number.isFinite(height) && width >= 1e-8 && height >= 1e-8 && width <= 1e12 && height <= 1e12;
}
