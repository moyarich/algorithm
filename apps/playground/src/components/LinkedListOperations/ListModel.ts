export type Link = number | null;
export type ListNode = { value: string; next: Link; prev?: Link };

export function createListNodes(values: readonly string[]): ListNode[] {
  return values.map((value, i) => ({ value, next: i + 1 < values.length ? i + 1 : null }));
}

export function inspectChain(nodes: readonly ListNode[], head: Link) {
  const ids: number[] = [];
  const seen = new Set<number>();
  let current = head;
  while (current !== null && !seen.has(current)) {
    if (!Number.isInteger(current) || current < 0 || current >= nodes.length) throw new RangeError("Invalid node reference: " + current);
    seen.add(current);
    ids.push(current);
    current = nodes[current].next;
  }
  return { ids, values: ids.map(id => nodes[id].value), cycle: current };
}
