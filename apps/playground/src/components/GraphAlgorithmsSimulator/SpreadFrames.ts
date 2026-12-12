type SpreadFrame = { grid: number[][]; minute: number; fresh: number; note: string };
export function spreadFrames(input: readonly (readonly number[])[]): SpreadFrame[] {
  const grid = input.map(row => [...row]);
  let queue: [number, number][] = [];
  let fresh = 0, minute = 0;
  const frames: SpreadFrame[] = [];
  const record = (note: string) => frames.push({ grid: grid.map(row => [...row]), minute, fresh, note });
  grid.forEach((row,r) => row.forEach((value,c) => {
    if (value === 2) queue.push([r,c]);
    if (value === 1) fresh++;
  }));
  record("Initial scan: enqueue every source");
  while (fresh > 0 && queue.length) {
    const next: [number, number][] = [];
    minute++;
    for (const [r,c] of queue) {
      for (const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nr = r+dr, nc = c+dc;
        if (grid[nr]?.[nc] !== 1) continue;
        grid[nr][nc] = 2;
        fresh--;
        next.push([nr,nc]);
        record("Discover (" + nr + ", " + nc + ")");
      }
    }
    queue = next;
  }
  record("Result: " + (fresh ? -1 : minute));
  return frames;
}

