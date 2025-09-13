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
    /** Default number of products to load per page */
    DEFAULT_LIMIT: 100,
    
    /** Number of attributes to load per page in attribute search */
    ATTRIBUTES_PER_PAGE: 30,
} as const;

/**
 * Application Limits
 * 
 * These limits help prevent performance issues and maintain
 * a good user experience by restricting resource-intensive operations.
 */
export const LIMITS = {
    /** Maximum number of filter rules allowed */
    MAX_FILTER_RULES: 30,
    
    /** Maximum number of columns that can be selected */
    MAX_COLUMNS: 30,
    
    /** Maximum attributes per supplier (system constraint) */
    MAX_ATTRIBUTES_PER_SUPPLIER: 1000,
    
    /** Expected products per supplier range (system constraint) */
    EXPECTED_PRODUCTS_RANGE: {
        MIN: 10000,
        MAX: 300000,
    },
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

/**
 * UI Configuration
 */
export const UI_CONFIG = {
    /** Maximum height for table container (CSS value) */
    TABLE_MAX_HEIGHT: "70vh",
    
    /** Maximum height for attribute dropdown list */
    DROPDOWN_MAX_HEIGHT: "300px",
    
    /** Maximum height for rich text cells in table */
    RICH_TEXT_CELL_MAX_HEIGHT: "8rem", // 32 * 0.25rem = 8rem
} as const;

/**
 * Local Storage Keys
 * 
 * Consistent keys for storing data in browser local storage.
 */
export const STORAGE_KEYS = {
    /** Key for storing saved filter views */
    SAVED_VIEWS: "trustana_saved_views",
    
    /** Key for storing attribute metadata cache */
    ATTRIBUTE_CACHE: "trustana_attribute_cache",
} as const;

/**
 * API Configuration
 */
export const API_CONFIG = {
    /** Base URL for API calls (falls back to localhost in development) */
    BASE_URL: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000",
    
    /** API endpoints */
    ENDPOINTS: {
        PRODUCTS: "/api/products",
        ATTRIBUTES: "/api/attributes",
        METRICS: "/api/metrics",
        ERRORS: "/api/errors",
    },
} as const;

/**
 * Error Messages
 * 
 * Standardized error messages used throughout the application.
 */
export const ERROR_MESSAGES = {
    NETWORK_ERROR: "Network connection failed. Please check your internet connection.",
    SERVER_ERROR: "Server error occurred. Please try again later.",
    LOAD_PRODUCTS_ERROR: "Failed to load products. Please try again.",
    SAVE_VIEW_ERROR: "Could not save your view. Please try again.",
    LOAD_ATTRIBUTES_ERROR: "Failed to load attribute metadata for preset columns",
} as const;

/**
 * Success Messages
 * 
 * Standardized success messages for user feedback.
 */
export const SUCCESS_MESSAGES = {
    VIEW_SAVED: "View saved successfully",
    VIEW_DELETED: "View deleted successfully",
} as const;