import {Product} from "../types/product";
import {SupplierAttribute} from "../types/attribute";
mport type {InternalQuerySort} from "../types/query-engine/common";
import {InternalQueryResponse} from "../types/query-engine/common";
import {ProductQuery} from "../types/query-engine/product";
import {SupplierAttributeQuery} from "../types/query-engine/attribute";

export type ApiError = {
    status: number;
    message: string;
    details?: unknown;
};

function withTrace(init?: RequestInit): RequestInit {
    const headers = new Headers(init?.headers);
    try {
        headers.set("x-trace-id", crypto.randomUUID());
    } catch {
        // ignore if crypto unsupported
    }
    return {
        ...init,
        headers,
    };
}

async function handleResponse<T>(res: Response): Promise<T> {
    if (!res.ok) {
        let details: unknown;
        try {
            const text = await res.text();
            try {
                details = text ? JSON.parse(text) : undefined;
            } catch {
                details = text;
            }
        } catch {
            // swallow parse errors, keep details undefined
            details = undefined;
        }

        let message = res.statusText || "Request failed";
        if (details && typeof details === "object" && "error" in details) {
            const maybe = (details as { error?: unknown }).error;
            if (typeof maybe === "string" && maybe) message = maybe;
        }

        throw {
            status: res.status,
            message,
            details,
        };
    }
    return (await res.json()) as T;
}

async function fetchWithRetry<T>(input: string, init: RequestInit, retries = 3, backoffMs = 300): Promise<T> {
    let attempt = 0;
    let lastError: unknown = undefined;
    while (attempt <= retries) {
        try {
            const res = await fetch(input, withTrace(init));
            return await handleResponse<T>(res);
        } catch (e) {
            lastError = e;
            if (attempt === retries) break;
            const delay = backoffMs * Math.pow(2, attempt); // exponential backoff
            await new Promise((r) => setTimeout(r, delay));
            attempt += 1;
        }
    }
    throw lastError instanceof Error ? lastError : new Error("Request failed after retries");
}

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || ""; // same origin

export function fetchProducts(query: ProductQuery): Promise<InternalQueryResponse<Product>> {
    return fetchWithRetry<InternalQueryResponse<Product>>(`${baseUrl}/api/products`, {
        method: "POST",
        body: JSON.stringify(query),
    });
}

export function fetchAttributes(query: SupplierAttributeQuery): Promise<InternalQueryResponse<SupplierAttribute>> {
    return fetchWithRetry<InternalQueryResponse<SupplierAttribute>>(`${baseUrl}/api/attributes`, {
        method: "POST",
        body: JSON.stringify(query),
    });
}

export type SavedView = {
    name: string;
    filter: ProductQuery["filter"];
    columns: string[];
};

export type SavedViewMap = Record<string, SavedView>;

const SAVED_VIEWS_KEY = "savedViews";

function readViewsMap(): SavedViewMap {
    if (typeof window === "undefined") return {};
    try {
        const raw = localStorage.getItem(SAVED_VIEWS_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
            return parsed as SavedViewMap;
        }
        return {};
    } catch {
        return {};
    }
}

export function getSavedViews(): SavedView[] {
    const map = readViewsMap();
    return Object.values(map);
}

export function saveView(view: SavedView) {
    if (typeof window === "undefined") return;
    const map = readViewsMap();
    map[view.name] = view;
    localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(map));
}

export function deleteView(name: string) {
    if (typeof window === "undefined") return;
    const map = readViewsMap();
    delete map[name];
    localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(map));
}

// Simple hash function for creating shorter URLs
function simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
}

// Persistent cache for state hashes using localStorage
const STATE_CACHE_KEY = 'trustana_state_cache';

function getStateCache(): Map<string, unknown> {
    if (typeof window === 'undefined') return new Map();
    try {
        const cached = localStorage.getItem(STATE_CACHE_KEY);
        if (cached) {
            const entries = JSON.parse(cached);
            return new Map(entries);
        }
    } catch (e) {
        console.warn('Failed to load state cache from localStorage:', e);
    }
    return new Map();
}

function saveStateCache(cache: Map<string, unknown>) {
    if (typeof window === 'undefined') return;
    try {
        const entries = Array.from(cache.entries());
        localStorage.setItem(STATE_CACHE_KEY, JSON.stringify(entries));
    } catch (e) {
        console.warn('Failed to save state cache to localStorage:', e);
    }
}

let stateCache = getStateCache();

export function encodeFilterToUrl(filter: ProductQuery["filter"], columns: string[], searchParams: URLSearchParams, sort?: InternalQuerySort, attributeMap?: Record<string, { name: string; type: string }>) {
    // Include attribute metadata for columns to avoid API fetches when loading shared URLs
    const columnMetadata: Record<string, { name: string; type: string }> = {};
    if (attributeMap) {
        columns.forEach(col => {
            if (attributeMap[col]) {
                columnMetadata[col] = {
                    name: attributeMap[col].name,
                    type: attributeMap[col].type
                };
            }
        });
    }
    
    const state = { 
        filter, 
        columns, 
        sort,
        ...(Object.keys(columnMetadata).length > 0 && { columnMetadata })
    };
    
    const raw = JSON.stringify(state);
    
    // Always use hash-based approach for shorter URLs
    const hash = simpleHash(raw);
    stateCache.set(hash, state);
    saveStateCache(stateCache); // Persist to localStorage
    searchParams.set("s", hash); // Use short parameter name
    searchParams.delete("state"); // Remove old parameter if it exists
}

export function decodeFilterFromUrl(searchParams: URLSearchParams): {
    filter?: ProductQuery["filter"];
    columns?: string[];
    sort?: InternalQuerySort;
    columnMetadata?: Record<string, { name: string; type: string }>;
} {
    // Try short hash format first
    const hash = searchParams.get("s");
    if (hash) {
        // Refresh cache from localStorage if needed
        if (stateCache.size === 0) {
            stateCache = getStateCache();
        }
        
        const cachedState = stateCache.get(hash);
        if (cachedState) {
            return cachedState;
        }
        // If hash not found in cache, fall back to empty state
        console.warn('State hash not found in cache:', hash);
        return {};
    }
    
    // Fall back to full state format
    const raw = searchParams.get("state");
    if (!raw) return {};
    try {
        return JSON.parse(decodeURIComponent(raw));
    } catch {
        return {};
    }
}
