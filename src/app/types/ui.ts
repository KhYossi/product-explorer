/**
 * Filter Rule Type Definition
 * 
 * Represents a single filter rule in the UI that gets converted
 * to MongoDB-style query operators for the backend API.
 * 
 * @example
 * ```ts
 * // Exact match filter
 * const exactMatch: FilterRule = {
 *   key: "brand",
 *   operator: "$eq",
 *   value: "Nike"
 * };
 * 
 * // Range filter
 * const priceFilter: FilterRule = {
 *   key: "price",
 *   operator: "$gte", 
 *   value: "100"
 * };
 * 
 * // Multi-value filter
 * const categoryFilter: FilterRule = {
 *   key: "category",
 *   operator: "$in",
 *   value: "electronics,books,clothing"
 * };
 * 
 * // Text search filter
 * const searchFilter: FilterRule = {
 *   key: "description",
 *   operator: "$regex",
 *   value: "premium"
 * };
 * ```
 */
export type FilterRule = {
  /** 
   * The field name to filter on. Can be a SKU field or an attribute key.
   * For product attributes, this should match the attribute's key property.
   */
  key: string;
  
  /** 
   * MongoDB-style comparison operator:
   * - $eq: Equals (exact match)
   * - $ne: Not equals  
   * - $regex: Regular expression match
   * - $gt: Greater than (numeric)
   * - $gte: Greater than or equal (numeric)
   * - $lt: Less than (numeric)
   * - $lte: Less than or equal (numeric)
   * - $in: In array (comma-separated values)
   * - $exists: Field exists (true/false)
   */
  operator: "$eq" | "$ne" | "$regex" | "$gt" | "$gte" | "$lt" | "$lte" | "$in" | "$exists";
  
  /** 
   * The filter value as a string. Format depends on operator:
   * - For $in: comma-separated values ("value1,value2,value3")
   * - For $exists: "true" or "false"
   * - For numeric comparisons: string representation of number ("100")
   * - For null values: "null"
   * - For boolean values: "true" or "false"
   * - For text: the actual text value
   */
  value: string;
};
