/**
 * Application Constants
 * 
 * Centralized configuration values for the Trustana Product Explorer.
 * These constants define limits, defaults, and other configuration
 * values used throughout the application.
 */

/**
 * Pagination Configuration
 */
export const PAGINATION = {
    /** Default number of products to load per page (reduced for better performance) */
    DEFAULT_LIMIT: 100,

    /** Available page size options for users to choose from */
    PAGE_SIZE_OPTIONS: [25, 50, 100, 200, 500] as const,
    
    /** Number of attributes to load per page in attribute search */
    ATTRIBUTES_PER_PAGE: 30,
} as const;


/**
 * Debounce Delays (in milliseconds)
 * 
 * These values control how long to wait before triggering
 * actions after user input stops, helping to reduce API calls
 * and improve performance.
 */
export const DEBOUNCE_DELAYS = {
    /** Delay for SKU search input */
    SKU_SEARCH: 500,
    
    /** Delay for filter rule changes */
    FILTER_RULES: 400,
    
    /** Delay for attribute search in dropdowns */
    ATTRIBUTE_SEARCH: 300,
} as const;

/**
 * Default Column Configuration
 * 
 * These are the default columns shown when the application
 * first loads or when filters are reset.
 */
export const DEFAULT_COLUMNS = ["name", "brand"] as const;

