export type Point = readonly [number, number];

export type EdgeGeometry = {
  path: string;
  label: Point;
};

export function edgeGeometry(
  from: Point,
  to: Point,
  radius = 18,
  directed = true,
  offset = 0,
  selfLoop = true,
): EdgeGeometry {
  const [x, y] = from;
  const [u, v] = to;
  const length = Math.hypot(u - x, v - y);
  if (length === 0) {
    if (!selfLoop) return { path: "", label: from };
    const r = Math.max(1, radius);
    const a = r * Math.SQRT1_2;
    return {
      path: `M ${x - a} ${y - a} C ${x - r * 2.4} ${y - r * 3}, ${x + r * 2.4} ${y - r * 3}, ${x + a} ${y - a}`,
      label: [x, y - r * 2.6],
    };
  }

  const dx = (u - x) / length;
  const dy = (v - y) / length;
  const endRadius = radius + (directed ? 3 : 0);
  // Clip parallel edges to the circular boundary, not its tangent.
  const lateral = Math.max(-radius, Math.min(radius, offset));
  const startInset = Math.sqrt(Math.max(0, radius ** 2 - lateral ** 2));
  const endInset = Math.sqrt(Math.max(0, endRadius ** 2 - lateral ** 2));
  const label: Point = [
    (x + u) / 2 - dy * (lateral + 12),
    (y + v) / 2 + dx * (lateral + 12),
  ];
  // Overlapping nodes have no visible straight connection between them.
  if (length <= startInset + endInset) return { path: "", label };

  const sx = x + dx * startInset - dy * lateral;
  const sy = y + dy * startInset + dx * lateral;
  const ex = u - dx * endInset - dy * lateral;
  const ey = v - dy * endInset + dx * lateral;
  return { path: `M ${sx} ${sy} L ${ex} ${ey}`, label };
}
