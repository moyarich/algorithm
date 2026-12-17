import type { CompiledGraphValue } from "./graphTypes.js";

export type Point = { x: number; y: number };

export function inDomain(value: CompiledGraphValue, x: number) {
  const [min, max] = value.domain ?? [-Infinity, Infinity];
  return (value.openStart ? x > min : x >= min) &&
    (value.openEnd ? x < (max ?? Infinity) : x <= (max ?? Infinity));
}

export function safeEvaluate(value: CompiledGraphValue, x: number) {
  try { return value.evaluate(x); } catch { return NaN; }
}

/** Evaluate a finite endpoint, even when it is excluded by a strict inequality. */
export function graphEndpoints(value: CompiledGraphValue) {
  if (!value.domain || value.integerOnly) return [];
  const [min,max] = value.domain;
  return ([[min,!!value.openStart],[max,!!value.openEnd]] as const).flatMap(([x,open]) => {
    if (x === undefined || !Number.isFinite(x)) return [];
    let y: number;
    try { y = open ? (value.evaluateEndpoint ?? value.evaluate)(x) : value.evaluate(x); } catch { return []; }
    return Number.isFinite(y) ? [{x,y,open}] : [];
  });
}
