export const filterOperatorLabels = {
  "$eq": "equals (=)",
  "$ne": "not equals (≠)", 
  "$regex": "contains",
  "$gt": "greater than (>)",
  "$gte": "greater than or equal (≥)",
  "$lt": "less than (<)",
  "$lte": "less than or equal (≤)",
  "$in": "in list",
  "$exists": "exists"
} as const;
