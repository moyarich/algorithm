import { useState } from "react";
import { TracePlayer } from "../TracePlayer/TracePlayer.js";

type Frame = { values: (number | string)[]; note: string; active: number; columns?: number };
export type DesignMode = "coins-greedy" | "jump" | "intervals" | "subsets" | "permutations" | "combinations" | "stairs" | "robber" | "coins" | "paths" | "min-path" | "lcs";

export function designFrames(mode: DesignMode, n: number): Frame[] {
  const frames: Frame[] = [];
  const add = (values: (number | string)[], note: string, active = -1, columns?: number) => frames.push({ values: [...values], note, active, columns });
  if (mode === "coins-greedy") {
    let remaining = n;
    const chosen: number[] = [];
    add(chosen, "Target: " + n);
    for (const coin of [4, 3, 1]) {
      while (remaining >= coin) {
        chosen.push(coin); remaining -= coin;
        add(chosen, "Choose " + coin + "; remaining " + remaining, chosen.length - 1);
      }
    }
    add(chosen, "Greedy used " + chosen.length + " coins; optimality is not guaranteed.");
  } else if (mode === "jump") {
    const nums = [2,3,1,1,4,0,0,1].slice(0,n);
    let farthest = 0;
    add(nums, "Start at index 0");
    for (let i=0;i<nums.length;i++) {
      if(i>farthest){add(nums,"Index "+i+" is unreachable",i);return frames;}
      farthest=Math.max(farthest,i+nums[i]);
      add(nums,"Farthest reachable index: "+farthest,i);
      if(farthest>=nums.length-1){add(nums,"End is reachable");return frames;}
    }
  } else if (mode === "intervals") {
    const intervals = [[1,3],[2,5],[4,6],[5,7],[7,9]].sort((a,b)=>a[1]-b[1]);
    let end=-Infinity;
    const chosen:string[]=[];
    add(chosen,"Sort by finishing time");
    for(const [start,finish] of intervals){
      const label=start+"–"+finish;
      if(start>=end){chosen.push(label);end=finish;add(chosen,"Keep "+label,chosen.length-1);}
      else add(chosen,"Skip overlapping "+label);
    }
  } else if (mode === "subsets" || mode === "permutations" || mode === "combinations") {
    const size=Math.min(n,4);
    const path:number[]=[];
    const used=new Set<number>();
    let count=0;
    function visit(start:number) {
      add(path,"Enter: ["+path.join(", ")+"]",path.length-1);
      if(mode==="subsets" || (mode==="permutations" && path.length===size) || (mode==="combinations" && path.length===2)){
        count++;add(path,"Record answer "+count);
        if(mode!=="subsets")return;
      }
      for(let i=mode==="permutations"?1:start;i<=size;i++){
        if(used.has(i))continue;
        used.add(i);path.push(i);visit(i+1);path.pop();used.delete(i);
        add(path,"Undo choice "+i);
      }
    }
    visit(1);add([],"Recorded "+count+" answers");
  } else if(mode==="paths" || mode==="min-path" || mode==="lcs"){
    const a="ABCBD", b="ACBD";
    const rows=mode==="lcs"?a.length+1:Math.min(n,5);
    const cols=mode==="lcs"?b.length+1:4;
    const dp=Array<number>(rows*cols).fill(0);
    add(dp,"Initialize table",-1,cols);
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const i=r*cols+c;
      const above=r?dp[i-cols]:0,left=c?dp[i-1]:0;
      if(mode==="paths")dp[i]=r===0||c===0?1:above+left;
      else if(mode==="min-path"){
        const cost=(r*3+c*2)%7+1;
        dp[i]=cost+(r===0?left:c===0?above:Math.min(above,left));
      }else dp[i]=!r||!c?0:a[r-1]===b[c-1]?dp[i-cols-1]+1:Math.max(above,left);
      add(dp,"Cell ("+r+", "+c+") = "+dp[i]+(mode==="min-path"?" (cell cost "+((r*3+c*2)%7+1)+")":""),i,cols);
    }
    add(dp,"Answer: "+dp[dp.length-1],dp.length-1,cols);
  } else {
    const dp=Array<number>(n+1).fill(mode==="coins"?Infinity:0);
    dp[0]=mode==="stairs"?1:0;
    add(dp,"Base case",0);
    for(let i=1;i<=n;i++){
      if(mode==="stairs")dp[i]=dp[i-1]+(i>=2?dp[i-2]:0);
      else if(mode==="robber"){
        const value=(i*7)%11+1;
        dp[i]=Math.max(dp[i-1],value+(i>=2?dp[i-2]:0));
      }else for(const coin of [1,3,4])if(i>=coin)dp[i]=Math.min(dp[i],dp[i-coin]+1);
      add(dp,"Compute dp["+i+"] = "+dp[i]+(mode==="robber"?" (house value "+((i*7)%11+1)+")":""),i);
    }
    add(dp,"Answer: "+dp[n],n);
  }
  return frames;
}

export function DesignSimulator({ mode }: { mode: DesignMode }) {
  const [n,setN]=useState(mode==="subsets"||mode==="permutations"||mode==="combinations"?4:mode==="paths"||mode==="min-path"?4:6);
  const fixed=mode==="intervals"||mode==="lcs";
  return <div>
    {!fixed&&<label>Input size / target: {n} <input type="range" min={2} max={mode==="jump"?8:mode==="subsets"||mode==="permutations"||mode==="combinations"?4:mode==="paths"||mode==="min-path"?5:12} value={Math.min(n,mode==="jump"?8:mode==="subsets"||mode==="permutations"||mode==="combinations"?4:mode==="paths"||mode==="min-path"?5:12)} onChange={e=>setN(Number(e.target.value))}/></label>}
    <TracePlayer key={mode+n} frames={designFrames(mode,n)} render={frame=><>
      <p role="status">{frame.note}</p>
      {mode==="lcs"&&<p>Sequences: ABCBD and ACBD</p>}
      <div style={{display:"grid",gridTemplateColumns:frame.columns?"repeat("+frame.columns+", minmax(0, 1fr))":"repeat(auto-fit, minmax(42px, 1fr))",gap:4}}>
        {frame.values.map((value,i)=><code key={i} style={{border:"1px solid currentColor",padding:8,textAlign:"center",background:frame.active===i?"var(--mf-accent, #667eea)":undefined}}>{value===Infinity?"∞":value}</code>)}
      </div>
    </>}/>
  </div>;
}
