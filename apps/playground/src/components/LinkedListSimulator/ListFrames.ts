type ListFrame = { nodes: number[]; active: number; note: string };
export function listFrames(values: readonly number[], mode: "traverse" | "reverse" | "insert" | "delete" | "middle"): ListFrame[] {
  const frames: ListFrame[] = [{ nodes: [...values], active: -1, note: "Start at head" }];
  const add = (nodes: readonly number[], active: number, note: string) => frames.push({ nodes: [...nodes], active, note });
  if (mode === "reverse") {
    const reversed: number[] = [];
    const remaining = [...values];
    while (remaining.length) {
      reversed.unshift(remaining.shift()!);
      add([...reversed, ...remaining], reversed.length - 1, "Reversed prefix: " + reversed.join(" → ") + " · remaining: " + (remaining.join(" → ") || "None"));
    }
  } else if (mode === "insert") {
    add(values, 0, "Save the old head");
    add([9, ...values], 0, "Link new node to old head and update head");
  } else if (mode === "delete") {
    add(values, 0, "Save head.next");
    add(values.slice(1), 0, "Update head to its successor");
  } else {
    for (let i = 0; i < values.length; i++) {
      if (mode === "middle" && i * 2 >= values.length) break;
      add(values, i, mode === "middle" ? "Slow index " + i + ", fast index " + (i * 2) : "Visit node " + values[i]);
    }
    if (mode === "middle") add(values, values.length ? Math.floor(values.length / 2) : -1, values.length ? "Middle node" : "Empty list");
    else add(values, -1, "Reached None");
  }
  return frames;
}
