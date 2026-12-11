export const listValues = [1, 2, 3, 4, 5] as const;
export const middleCases = [
  { values: [], index: -1 },
  { values: [1], index: 0 },
  { values: [1, 2, 3], index: 1 },
  { values: [1, 2, 3, 4], index: 2 },
];

export const playlistValues = ["Sunrise","Neon","Drift","Ember"] as const;
export const palindromeCases = [{values:["a","b","a"],expected:true},{values:["a","b","b","a"],expected:true},{values:["a","b","c"],expected:false},{values:[],expected:true}];
export const reorderCases = [{from:0,to:3},{from:3,to:0},{from:1,to:2},{from:2,to:1}];
