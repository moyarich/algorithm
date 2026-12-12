/** Shared examples used by the top-down and bottom-up lessons. */
export const stairExample = 4;
export const coinExamples = [
  { label: "1, 3, 4 → 6", values: [1, 3, 4], n: 6 },
  { label: "2 → 3", values: [2], n: 3 },
  { label: "2, 4 → 7", values: [2, 4], n: 7 },
  { label: "Zero amount", values: [1, 3, 4], n: 0 },
];
export const rewardExamples = [
  [2, 7, 9, 3, 1], [2, 1, 1, 2], [], [5],
  [2, 7, 9, 3], [6, 10, 6],
];
