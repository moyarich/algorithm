import { assert, test } from "vitest";
import { houseValues, houseCases, coinValues } from "./fixtures/algorithms.js";
import { tabulationFrames } from "../src/components/DesignSimulator/TabulationDecisions.ts";
const last=(...args:Parameters<typeof tabulationFrames>)=>tabulationFrames(...args).at(-1)!;
test("stairs full and rolling agree at all selectable sizes",()=>{for(let n=0;n<=10;n++)assert.equal(last("stairs",[],n).result,last("stairs",[],n,"rolling").result);assert.equal(last("stairs",[],5).result,8);});
test("overwriting old state corrupts rolling update",()=>assert.notEqual(last("stairs",[],5,"rolling",true).result,8));
test("robber prefix, suffix and rolling agree",()=>{for(const input of houseCases){const expected=last("robber",input,0).result;assert.equal(last("robber",input,0,"suffix").result,expected);assert.equal(last("robber",input,0,"rolling").result,expected);}});
test("house reconstruction is nonadjacent and optimal",()=>{const values=houseValues,f=last("robber",values,0);assert.deepEqual(f.selected,[0,2,4]);assert.equal(f.selected.reduce((s,i)=>s+values[i],0),12);});
test("coin change preserves impossible states and reconstructs optimal coins",()=>{assert.deepEqual(last("coins",coinValues,6).selected,[3,3]);assert.equal(last("coins",[2],3).result,-1);assert.equal(last("coins",[2],0).result,0);});
