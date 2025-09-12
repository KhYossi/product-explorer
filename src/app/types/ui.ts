export type FilterRule = {
  key: string; // field name: skuId or attribute key under attributes
  operator: "$eq" | "$ne" | "$regex" | "$gt" | "$gte" | "$lt" | "$lte" | "$in" | "$exists";
  value: string; // For $in use comma-separated values; for booleans use true/false; use "null" for null
};
