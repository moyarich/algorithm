import { CartesianGraph, type GraphValue } from "../CartesianGraph/CartesianGraph.js";
import type { Growth } from "./GrowthCount.js";

// Plot representative mathematical functions, not rounded algorithm-specific counts.
export function growthValue(kind: Growth, n: number): number {
  switch (kind) {
    case "constant": return 1;
    case "binary": return Math.log2(n);
    case "linear": return n;
    case "n-log-n": return n * Math.log2(n);
    case "square": return n * n;
    case "subsets": return 2 ** n;
    case "permutations": return Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
    default: throw new RangeError("Not a comparison growth function");
  }
}


const values: readonly GraphValue[] = [
  { id: "constant", description: "Work stays the same as input grows.", label: "O(1)", equation: "y = 1", color: "#0089ef", expression: "1", domain: [1] },
  { id: "binary", description: "Doubling the input adds one unit of work.", label: "O(log n)", equation: String.raw`y = \log_2(x)`, color: "#08b653", expression: "log2(x)", domain: [1] },
  { id: "linear", description: "Doubling the input doubles the work.", label: "O(n)", equation: "y = x", color: "#efc535", expression: "x", domain: [1] },
  { id: "n-log-n", description: "Work grows slightly faster than linear.", label: "O(n log n)", equation: String.raw`y = x\log_2(x)`, color: "#f47721", expression: "x * log2(x)", domain: [1] },
  { id: "square", description: "Doubling the input quadruples the work.", label: "O(n²)", equation: "y = x^2", color: "#af8bea", expression: "x^2", domain: [1] },
  { id: "subsets", description: "Each additional input doubles the work.", label: "O(2ⁿ)", equation: "y = 2^x", color: "#ef9da9", expression: "2^x", domain: [1] },
  { id: "permutations", description: "Work grows as the product of the integers from 1 to x. The curve uses the gamma extension between integer inputs.", label: "O(n!)", equation: String.raw`y = \Gamma(x+1)`, color: "#c74383", expression: "gamma(x + 1)", domain: [1] },
];

export function GrowthComparison() {
  return <section aria-label="Complexity growth comparison">
    <CartesianGraph values={values} />
    <small>Representative growth functions for x ≥ 1. The factorial curve uses the gamma function between integer inputs.</small>
  </section>;
}
