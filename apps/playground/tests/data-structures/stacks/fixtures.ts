export const bracketCases = [
  ["([{}])", "true"],
  ["([)]", "false"],
  ["(()", "false"],
  [")(", "false"],
  ["", "true"],
] as const;
export const rpnCases = [
  { input: ["2", "1", "+", "3", "*"], expected: "9" },
  { input: ["3", "4", "-"], expected: "-1" },
  { input: ["-7", "3", "/"], expected: "-2" },
];
export const temperatureCases = [
  { input: ["73","74","75","71","69","72","76","73"], expected: "1, 1, 4, 2, 1, 1, 0, 0" },
  { input: ["60","65","70","75"], expected: "1, 1, 1, 0" },
  { input: ["75","70","65","60"], expected: "0, 0, 0, 0" },
  { input: ["70","70","71"], expected: "2, 1, 0" },
];
export const duplicateMinimum = ["5","3","7","3","pop","min","pop","min","pop","min"] as const;
export const growthInput = ["4","7","2","9","5"] as const;
