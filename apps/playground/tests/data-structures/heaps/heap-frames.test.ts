import { expect, test } from "vitest";
import { heapFrames } from "../../../src/components/DataStructureSimulator/HeapFrames.js";
import { heapTraceCases } from "./fixtures.js";
test.each(heapTraceCases)("%s restores min and max heap invariants",mode=>{
  for(const maximum of [false,true]){
    const frames=heapFrames(mode,maximum,1);
    const final=frames.at(-1)!;
    expect(final.note).toBe("Heap property restored");
    expect(final.values).toHaveLength(mode==="pop"?5:7);
    for(let i=1;i<final.values.length;i++){
      const parent=final.values[Math.floor((i-1)/2)];
      expect(maximum?parent>=final.values[i]:parent<=final.values[i]).toBe(true);
    }
  }
});
