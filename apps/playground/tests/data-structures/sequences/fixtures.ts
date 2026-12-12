export const sequenceCases = [
  {mode:"stack",removals:["Pop 2","Pop 7","Pop 4"],peek:"Peek: 2"},
  {mode:"queue",removals:["Dequeue 4","Dequeue 7","Dequeue 2"],peek:"Peek: 4"},
  {mode:"deque",removals:["Remove back: 2","Dequeue 9","Dequeue 4","Dequeue 7"],peek:"Peek: 9"},
] as const;

export const nestedInput = [1,[2,3],[4,[5]],6];
