type Edge = readonly [number, number];
export type Graph = { label: string; size: number; edges: readonly Edge[] };
export type DepthFirstMode = "undirected-cycle" | "directed-cycle" | "dfs-topological";
type State = "UNSEEN" | "ACTIVE" | "DONE" | "VISITED";
export type Frame = {
  states: State[];
  stack: Edge[];
  finish: number[];
  note: string;
  edge?: Edge;
  current?: Edge;
  cycle?: boolean;
  order?: number[];
};
export function depthFirstFrames(graph: Graph, mode: DepthFirstMode): Frame[] {
  if (!Number.isInteger(graph.size) || graph.size < 0) throw new RangeError("Invalid graph size");
  if (graph.edges.some(([a,b]) => !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= graph.size || b >= graph.size)) throw new RangeError("Invalid graph endpoint");
  const isDirected = mode !== "undirected-cycle";
  const adjacency: number[][] = Array.from({length:graph.size}, () => []);
  for (const [a,b] of graph.edges) {
    adjacency[a].push(b);
    if (!isDirected) adjacency[b].push(a);
  }
  adjacency.forEach(list => list.sort((a,b) => a-b));
  const states: State[] = Array.from({length:graph.size}, () => "UNSEEN");
  const stack: Edge[] = [];
  const finish: number[] = [];
  const frames: Frame[] = [];
  const record = (note: string, details: Partial<Pick<Frame,"edge"|"current"|"cycle"|"order">> = {}) =>
    frames.push({states:[...states],stack:[...stack],finish:[...finish],note,...details});
  record("Initialize all vertices");
  if (!isDirected) {
    for (let start=0; start<graph.size; start++) {
      if (states[start] !== "UNSEEN") continue;
      states[start] = "VISITED";
      stack.push([start,-1]);
      record("Start component at " + start);
      while (stack.length) {
        const current = stack.pop()!;
        const [node,parent] = current;
        record("Pop (" + node + ", " + parent + ")", {current});
        for (const neighbor of adjacency[node]) {
          const edge: Edge = [node,neighbor];
          if (neighbor === parent) {
            record("Skip parent edge", {edge,current});
          } else if (states[neighbor] !== "UNSEEN") {
            record("Visited non-parent neighbor: cycle found", {edge,current,cycle:true});
            return frames;
          } else {
            states[neighbor] = "VISITED";
            stack.push([neighbor,node]);
            record("Discover and push " + neighbor, {edge,current});
          }
        }
      }
    }
    record("All components checked: no cycle", {cycle:false});
    return frames;
  }
  function visit(node: number, parent: number): boolean {
    states[node] = "ACTIVE";
    stack.push([node,parent]);
    record("Enter " + node + ": ACTIVE");
    for (const neighbor of adjacency[node]) {
      const edge: Edge = [node,neighbor];
      record("Inspect " + node + " → " + neighbor + ": " + states[neighbor], {edge});
      if (states[neighbor] === "ACTIVE") {
        record("ACTIVE destination: directed cycle found", {edge,cycle:true});
        return false;
      }
      if (states[neighbor] === "UNSEEN" && !visit(neighbor,node)) return false;
    }
    states[node] = "DONE";
    finish.push(node);
    stack.pop();
    record("Finish " + node + ": DONE");
    return true;
  }
  for (let node=0; node<graph.size; node++) {
    if (states[node] === "UNSEEN" && !visit(node,-1)) return frames;
  }
  record(mode === "dfs-topological" ? "Reverse finish list" : "Every course can be completed", {
    cycle:false,
    ...(mode === "dfs-topological" ? {order:[...finish].reverse()} : {}),
  });
  return frames;
}

