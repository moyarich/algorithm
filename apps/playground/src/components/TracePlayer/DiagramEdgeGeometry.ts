export type Point = readonly [number, number];

export function edgeGeometry(from: Point, to: Point, radius = 18, directed = true, offset = 0) {
  const [x,y] = from, [u,v] = to;
  if (x === u && y === v) {
    return { path: `M ${x-10} ${y-13} C ${x-42} ${y-55}, ${x+42} ${y-55}, ${x+10} ${y-13}`, label: [x,y-47] as Point };
  }
  const length = Math.hypot(u-x,v-y);
  const dx=(u-x)/length, dy=(v-y)/length;
  const endRadius=radius+(directed?3:0);
  const sx=x+dx*radius-dy*offset, sy=y+dy*radius+dx*offset;
  const ex=u-dx*endRadius-dy*offset, ey=v-dy*endRadius+dx*offset;
  return { path: `M ${sx} ${sy} L ${ex} ${ey}`, label: [(x+u)/2-dy*(offset+12),(y+v)/2+dx*(offset+12)] as Point };
}
