export type Cell=readonly [number,number];
type GridFrame={note:string;distances:number[][];queue:Cell[];active?:Cell;probe?:Cell;path:Cell[];result?:number};
export function gridBfsFrames(grid:readonly (readonly number[])[]):GridFrame[]{
  const rows=grid.length,cols=grid[0]?.length??0;
  const distances=grid.map(row=>row.map(()=>-1));
  const parents=new Map<string,Cell>();
  const queue:Cell[]=[],frames:GridFrame[]=[];
  let active:Cell|undefined,probe:Cell|undefined,path:Cell[]=[],result:number|undefined;
  const record=(note:string)=>frames.push({note,distances:distances.map(row=>[...row]),queue:[...queue],active,probe,path:[...path],result});
  if (grid.some(row=>row.length!==cols)) throw new RangeError("Expected rectangular grid");
  if (!rows||!cols||grid[0][0]!==0||grid[rows-1][cols-1]!==0){result=-1;record("No traversable start or goal");return frames;}
  queue.push([0,0]);distances[0][0]=0;record("Mark start visited and enqueue it");
  while(queue.length){
    active=queue.shift()!;probe=undefined;
    const [r,c]=active;record("Dequeue ("+r+", "+c+")");
    if(r===rows-1&&c===cols-1){
      result=distances[r][c];let cur:Cell|undefined=active;
      while(cur){path.unshift(cur);cur=parents.get(cur.join(","));}
      record("Goal reached at distance "+result);return frames;
    }
    for(const [dr,dc] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const nr=r+dr,nc=c+dc;probe=[nr,nc];
      if(nr<0||nr>=rows||nc<0||nc>=cols){record("Reject: outside grid");continue;}
      if(grid[nr][nc]===1){record("Reject: wall");continue;}
      if(distances[nr][nc]!==-1){record("Reject: already discovered");continue;}
      distances[nr][nc]=distances[r][c]+1;parents.set(probe.join(","),active);queue.push(probe);
      record("Discover and enqueue ("+nr+", "+nc+")");
    }
  }
  active=undefined;probe=undefined;result=-1;record("Queue exhausted: goal unreachable");return frames;
}

