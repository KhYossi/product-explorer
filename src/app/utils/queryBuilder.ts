/**
 * Query Builder Utility
 * 
 * This module provides utilities for building and parsing ProductQuery objects
 * from UI filter rules and search parameters. It handles type conversion,
 * validation, and proper query structure for the API.
 */

import type { FilterRule } from "../types/ui";
import type { ProductQuery } from "../types/query-engine/product";
import type { InternalFilterValue, InternalQuerySort } from "../types/query-engine/common";

/**
 * Parses a string input into its appropriate primitive type
 * 
 * @param input - The string input to parse
 * @returns The parsed value as string, number, boolean, or null
 * 
 * @example
 * ```ts
 * parsePrimitive("true") // returns true
 * parsePrimitive("123") // returns 123
 * parsePrimitive("null") // returns null
 * parsePrimitive("hello") // returns "hello"
 * ```
 */
export function parsePrimitive(input: string): string | number | boolean | null {
    const trimmed = input.trim();
    
    // Handle boolean values
    if (/^(true|false)$/i.test(trimmed)) {
        return trimmed.toLowerCase() === "true";
    }
    
    // Handle null
    if (/^null$/i.test(trimmed)) {
        return null;
    }
    
    // Handle numbers
    const num = Number(trimmed);
    if (!Number.isNaN(num) && trimmed !== "") {
        return num;
    }
    
    // Return as string if no other type matches
    return trimmed;
}

/**
 * Builds a ProductQuery object from filter rules and search parameters
 * 
 * @param filterRules - Array of filter rules from the UI
 * @param searchSku - SKU search string
 * @param offset - Pagination offset
 * @param limit - Pagination limit
 * @param sort - Optional sort configuration
 * @returns A properly structured ProductQuery object
 * 
 * @example
 * ```ts
 * const query = buildProductQuery(
 *   [{ key: "price", operator: "$gt", value: "100" }],
 *   "ABC",
 *   0,
 *   100,
 *   { field: "createdAt", direction: "desc" }
 * );
 * ```
 */
export function buildProductQuery(
    filterRules: FilterRule[], 
    searchSku: string, 
    offset: number, 
    limit: number, 
    sort?: InternalQuerySort
): ProductQuery {
    const filter: ProductQuery["filter"] = {};

    // Add SKU search filter if provided
    if (searchSku) {
        filter.skuId = { $regex: searchSku };
    }

    // Process attribute filters
    const attributesFilter: Record<string, InternalFilterValue> = {};
    
    // Ensure filterRules is iterable (defensive programming)
    const safeFilterRules = Array.isArray(filterRules) ? filterRules : [];
    
    for (const rule of safeFilterRules) {
        if (!rule.key) continue;
        
        const operator = rule.operator;
        let value: unknown = rule.value;
        
        // Handle numeric comparison operators
        if (["$gt", "$gte", "$lt", "$lte"].includes(operator)) {
            const numericValue = Number(rule.value);
            if (!Number.isNaN(numericValue)) {
                value = numericValue;
            }
        } 
        // Handle array-based operators ($in)
        else if (operator === "$in") {
            const arrayValue = rule.value
                .split(",")
                .map(s => s.trim())
                .filter(Boolean)
                .map(parsePrimitive);
            value = arrayValue as (string | number | boolean | null)[];
        } 
        // Handle existence operators
        else if (operator === "$exists") {
            const trimmedValue = rule.value.trim().toLowerCase();
            value = trimmedValue === "true" || trimmedValue === "1" || trimmedValue === "yes";
        } 
        // Handle equality operators
        else if (operator === "$eq" || operator === "$ne") {
            value = parsePrimitive(rule.value);
        } 
        // Handle regex operators (no transformation needed)
        else if (operator === "$regex") {
            value = rule.value;
        }
        
        attributesFilter[rule.key] = { [operator]: value } as InternalFilterValue;
    }
    
    // Add attributes filter only if there are attribute filters
    if (Object.keys(attributesFilter).length > 0) {
        filter.attributes = attributesFilter;
    }

    return {
        filter: Object.keys(filter).length > 0 ? filter : undefined,
        sort,
        pagination: { offset, limit },
    };
}

/**
 * Converts a ProductQuery filter back to FilterRule array for UI display
 * 
 * @param filter - The filter object from a ProductQuery
 * @returns Array of FilterRule objects for the UI
 * 
 * @example
 * ```ts
 * const rules = parseFilterToRules({
 *   attributes: {
 *     price: { $gt: 100 },
 *     category: { $in: ["electronics", "books"] }
 *   }
 * });
 * ```
 */
export function parseFilterToRules(filter: ProductQuery["filter"]): FilterRule[] {
    const rules: FilterRule[] = [];
    
    if (!filter?.attributes) return rules;
    
    const attributesFilter = filter.attributes as Record<string, InternalFilterValue>;
    
    for (const [key, filterValue] of Object.entries(attributesFilter)) {
        const operators = Object.keys(filterValue) as (keyof InternalFilterValue)[];
        
        if (operators.length > 0) {
            const operator = operators[0] as FilterRule["operator"];
            const rawValue = (filterValue as InternalFilterValue)[operator];
            
            let value: string = "";
            
            // Handle array values for $in operator
            if (operator === "$in" && Array.isArray(rawValue)) {
                value = rawValue
                    .map(item => String(item as string | number | boolean | null))
                    .join(",");
            } else {
                value = String(rawValue as string | number | boolean | null);
            }
            
            rules.push({
                key,
                operator,
                value,
            });
        }
    }
    
    return rules;
}

/**
 * Extracts SKU search from filter object
 * 
 * @param filter - The filter object from a ProductQuery
 * @returns The SKU search string or empty string if none
 */
export function extractSkuSearch(filter: ProductQuery["filter"]): string {
    const skuFilter = filter?.skuId;
    
    if (skuFilter && typeof skuFilter === "object" && "$regex" in skuFilter) {
        return skuFilter.$regex as string;
    }
    
    return "";
}