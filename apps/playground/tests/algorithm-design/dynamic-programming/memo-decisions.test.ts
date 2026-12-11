import { assert, test } from "vitest";
import { memoDefaults, coinValues, impossibleCoins } from "./fixtures.js";
import { memoFrames,type MemoOptions,type MemoCallEvent } from "../../../src/components/DesignSimulator/MemoDecisions.ts";
const run=(options:Partial<MemoOptions>)=>memoFrames({...memoDefaults,...options}).at(-1)!;
test("Fibonacci preserves answer with fewer calls",()=>{
 const naive=run({memo:false}),cached=run({});
 assert.equal(naive.result,8);assert.equal(naive.calls,25);
 assert.equal(cached.result,8);assert.equal(cached.calls,11);assert.equal(cached.hits,3);
 assert.equal(cached.computes,8);assert.equal(cached.cache.length,5);
});
test("stairs count and base cases",()=>{
 assert.equal(run({mode:"stairs",n:4}).result,5);
 assert.equal(run({mode:"stairs",n:0}).result,1);
});
test("robber recurrence and cache-key collision",()=>{
 assert.equal(run({mode:"robber"}).result,12);
 assert.equal(run({mode:"cache-key"}).result,12);
 assert.equal(run({mode:"cache-key",incompleteKey:true}).result,22);
 assert.equal(run({mode:"robber",values:[2,1,1,2]}).result,4);
});
test("coin change caches both feasible and infeasible values",()=>{
 assert.equal(run({mode:"coins",n:6,values:coinValues}).result,2);
 const impossible=run({mode:"coins",n:7,values:impossibleCoins});
 assert.equal(impossible.result,-1);assert.ok(impossible.cache.some(entry=>entry.value===Infinity));
 assert.equal(run({mode:"coins",n:0,values:[2]}).result,0);
});
test("snapshots retain historical cache state",()=>{
 const frames=memoFrames({mode:"fibonacci",n:6,values:[],memo:true});
 assert.deepEqual(frames[0].cache,[]);assert.equal(frames.at(-1)?.cache.length,5);
});

test("call events expose independent entry and exit stacks",()=>{
 const events:MemoCallEvent[]=[];
 const frames=memoFrames({...memoDefaults,n:3},event=>events.push(event));
 assert.deepEqual(events[0],{kind:"enter",state:"3",stack:["3"],calls:1});
 assert.deepEqual(events.at(-1),{kind:"return",state:"3",stack:[],calls:frames.at(-1)!.calls,value:2});
 assert.equal(events.filter(event=>event.kind==="enter").length,frames.at(-1)!.calls);
 assert.equal(events.filter(event=>event.kind==="return").length,frames.at(-1)!.calls);
});
