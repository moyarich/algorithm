export type Growth = "constant" | "alphabet" | "first-three" | "linear" | "half" | "binary" | "tree" | "n-log-n" | "square" | "five" | "product" | "two-pointers" | "subsets" | "permutations" | "constant-space" | "linear-space" | "square-space" | "branching" | "breadth" | "chart";

export function growthCount(kind: Growth, n: number, m: number): number {
  if (!Number.isSafeInteger(n) || n < 1 || !Number.isSafeInteger(m) || m < 1) throw new RangeError("Expected positive integer input sizes");
  switch (kind) {
    case "constant": case "constant-space": return 1;
    case "alphabet": return 26;
    case "first-three": return 3;
    case "half": return Math.floor(n / 2);
    case "binary": case "tree": return Math.floor(Math.log2(n)) + 1;
    case "n-log-n": return n * Math.ceil(Math.log2(n));
    case "square": case "square-space": return n * n;
    case "five": return 5 * n;
    case "product": return n * m;
    case "two-pointers": return 2 * n;
    case "subsets": case "branching": return 2 ** n;
    case "permutations": return Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
    case "breadth": return 2 ** Math.floor(Math.log2(n + 1) - 1);
    default: return n;
  }
}

