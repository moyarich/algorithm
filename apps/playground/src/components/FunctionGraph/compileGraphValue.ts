import { parse } from "mathjs";
import type { GraphValue, CompiledGraphValue } from "./graphTypes.js";

export function compileGraphValue(value: GraphValue): CompiledGraphValue {
  if (value.expression !== undefined) {
    try {
      const source = value.expression.trim().replace(/^y\s*=\s*/, "");
      const match = source.match(/^(.*?)\s*\{\s*(.*?)\s*\}$/);
      const node = parse(match ? match[1] : source);
      const constraint = match ? parse(match[2]).compile() : null;
      const compiled = node.compile();
      return { ...value, equation: value.equation ?? "y = " + node.toTex() + (match ? " \\quad " + parse(match[2]).toTex() : ""), evaluate: x => {
        try {
          if (constraint && constraint.evaluate({ x }) !== true) return NaN;
          const result: unknown = compiled.evaluate({ x });
          return typeof result === "number" ? result : NaN;
        } catch { return NaN; }
      } };
    } catch { return { ...value, equation: value.equation ?? value.expression, evaluate: () => NaN }; }
  }
  return { ...value, equation: value.equation ?? "", evaluate: value.evaluate ?? (() => NaN) };
}

