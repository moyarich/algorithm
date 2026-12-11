import { assert, test } from "vitest";
import { mixedValues, sortedValues, test as heapTest } from "./fixtures/heaps.js";
import { BinaryHeap } from "../src/components/DataStructureSimulator/BinaryHeap.ts";

function drain<T>(heap: BinaryHeap<T>): T[] {
  const result: T[] = [];
  while (heap.size) result.push(heap.pop()!);
  return result;
}

heapTest("empty and singleton heaps", ({ minHeap: heap }) => {
  assert.equal(heap.peek(), undefined);
  assert.equal(heap.pop(), undefined);
  heap.push(4);
  assert.equal(heap.peek(), 4);
  assert.equal(heap.pop(), 4);
  assert.equal(heap.size, 0);
});

test("bottom-up construction, duplicates, and negative values", () => {
  const input = [...mixedValues];
  const heap = new BinaryHeap<number>((a,b)=>a-b,input);
  assert.deepEqual(drain(heap), [...sortedValues]);
  assert.deepEqual(input, [...mixedValues]);
});

test("max comparator and mixed updates", () => {
  const heap = new BinaryHeap<number>((a,b)=>b-a,[3,1,8]);
  assert.equal(heap.pop(), 8);
  heap.push(9);
  heap.push(4);
  assert.deepEqual(drain(heap), [9,4,3,1]);
});

test("records are ordered by key then explicit tie-breaker", () => {
  const heap = new BinaryHeap<{key:number;id:number}>((a,b)=>a.key-b.key||a.id-b.id);
  for (const item of [{key:2,id:0},{key:1,id:2},{key:1,id:1}]) heap.push(item);
  assert.deepEqual(drain(heap).map(item=>item.id), [1,2,0]);
});

test("trace snapshots retain intermediate state and swaps", () => {
  const events: {kind:string;values:number[]}[] = [];
  const heap = new BinaryHeap<number>((a,b)=>a-b,[3,4,5],event=>events.push(event));
  heap.push(1);
  assert.deepEqual(events[0].values,[3,4,5]);
  assert.ok(events.some(event=>event.kind==="swap"));
  assert.deepEqual(heap.snapshot(),[1,3,5,4]);
  const snapshot=heap.snapshot();
  snapshot[0]=99;
  assert.equal(heap.peek(),1);
});

test("heap property remains valid over deterministic mixed operations", () => {
  const heap = new BinaryHeap<number>((a,b)=>a-b);
  const expected:number[]=[];
  for(let i=0;i<200;i++){
    const value=(i*37)%101-50;
    heap.push(value);expected.push(value);
    if(i%3===0){expected.sort((a,b)=>a-b);assert.equal(heap.pop(),expected.shift());}
    const values=heap.snapshot();
    for(let j=1;j<values.length;j++)assert.ok(values[Math.floor((j-1)/2)]<=values[j]);
  }
  assert.deepEqual(drain(heap),expected.sort((a,b)=>a-b));
});
