export type Edge = readonly [number, number];
type UnionFrame = { parent: number[]; rank: number[]; accepted: Edge[]; edge?: Edge; note: string };
export function unionFrames(edges: readonly Edge[]): UnionFrame[] {
  if (edges.some(([a,b]) => !Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < 1)) throw new RangeError("Expected positive integer vertex labels");
  const size = Math.max(0, ...edges.flat());
  const parent = Array.from({length:size+1}, (_,i) => i);
  const rank = parent.map(() => 0);
  const accepted: Edge[] = [];
  const frames: UnionFrame[] = [];
  const record = (note: string, edge?: Edge) => frames.push({parent:[...parent],rank:[...rank],accepted:[...accepted],edge,note});
  function find(v: number, edge: Edge): number {
    while (parent[v] !== v) {
      const previous = parent[v];
      parent[v] = parent[previous];
      if (previous !== parent[v]) record("Shorten parent of " + v + " to " + parent[v], edge);
      v = parent[v];
    }
    return v;
  }
  record("Initialize singleton components");
  for (const edge of edges) {
    const [a,b] = edge;
    record("Inspect edge " + edge.join("–"), edge);
    let x = find(a,edge), y = find(b,edge);
    if (x === y) {
      record("Redundant edge: [" + edge.join(", ") + "] (shared root " + x + ")",edge);
      return frames;
    }
    if (rank[x] < rank[y]) [x,y] = [y,x];
    parent[y] = x;
    if (rank[x] === rank[y]) rank[x]++;
    accepted.push(edge);
    record("Merge roots " + x + " and " + y,edge);
  }
  record("No redundant edge");
  return frames;
}

