import type { GraphValue } from "./graphTypes.js";

/** Infer interval endpoints for simple numeric inequalities and conjunctions.
 * Other predicates still work for evaluation, but do not imply a single interval.
 */
export function inferGraphDomain(predicate: string): Pick<GraphValue, "domain" | "openStart" | "openEnd"> {
  const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  let min = -Infinity, max = Infinity, openStart = false, openEnd = false;
  const clauses = predicate.trim().split(/\s*(?:\band\b|&&)\s*/);
  for (const clause of clauses) {
    const tokens = clause.trim().split(/\s*(<=|>=|<|>)\s*/);
    if (tokens.length !== 3 && tokens.length !== 5) return {};
    for (let i = 0; i < tokens.length - 2; i += 2) {
      let [left, operator, right] = tokens.slice(i,i+3);
      if (right === "x") {
        [left,right] = [right,left];
        operator = operator.replace(/[<>]/, sign => sign === "<" ? ">" : "<");
      }
      if (left !== "x" || !numeric.test(right)) return {};
      const n = Number(right);
      if (!Number.isFinite(n)) return {};
      const open = operator.length === 1;
      if (operator.startsWith(">")) {
        if (n > min) { min = n; openStart = open; }
        else if (n === min) openStart ||= open;
      } else {
        if (n < max) { max = n; openEnd = open; }
        else if (n === max) openEnd ||= open;
      }
    }
  }
  if (min > max || (min === max && (openStart || openEnd))) return {};
  return { domain: [min, Number.isFinite(max) ? max : undefined], openStart, openEnd };
}
