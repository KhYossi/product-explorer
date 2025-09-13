import {Product} from "../types/product";
import {SupplierAttribute} from "../types/attribute";
import type {InternalQuerySort} from "../types/query-engine/common";
import {InternalQueryResponse} from "../types/query-engine/common";
import {ProductQuery} from "../types/query-engine/product";
import {SupplierAttributeQuery} from "../types/query-engine/attribute";
import LZString from "lz-string";

export type ApiError = {
    status: number;
    message: string;
    details?: unknown;
};

function withTrace(init?: RequestInit): RequestInit {
    const headers = new Headers(init?.headers);
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        headers.set("x-trace-id", crypto.randomUUID());
    }
    return { ...init, headers };
}

async function handleResponse<T>(res: Response): Promise<T> {
    if (!res.ok) {
        const text = await res.text().catch(() => '');
        let details: unknown = text;
        let message = res.statusText || "Request failed";
        
        try {
            const parsed = JSON.parse(text);
            details = parsed;
            if (parsed?.error && typeof parsed.error === "string") {
                message = parsed.error;
            }
        } catch {
            // Use text as details if not JSON
        }

        throw { status: res.status, message, details };
    }
    return res.json();
}

async function fetchWithRetry<T>(input: string, init: RequestInit, retries = 3, backoffMs = 300): Promise<T> {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const res = await fetch(input, withTrace(init));
            return await handleResponse<T>(res);
        } catch (error) {
            if (attempt === retries) {
                throw error instanceof Error ? error : new Error("Request failed after retries");
            }
            await new Promise(resolve => setTimeout(resolve, backoffMs * Math.pow(2, attempt)));
        }
    }
    throw new Error("Request failed after retries");
}

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";

const postOptions = (body: unknown): RequestInit => ({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
});

export function fetchProducts(query: ProductQuery): Promise<InternalQueryResponse<Product>> {
    return fetchWithRetry(`${baseUrl}/api/products`, postOptions(query));
}

export function fetchAttributes(query: SupplierAttributeQuery): Promise<InternalQueryResponse<SupplierAttribute>> {
    return fetchWithRetry(`${baseUrl}/api/attributes`, postOptions(query));
}

export type SavedView = {
    name: string;
    filter: ProductQuery["filter"];
    columns: string[];
    columnMetadata?: Record<string, { name: string; type: string }>;
};

export type SavedViewMap = Record<string, SavedView>;

const SAVED_VIEWS_KEY = "savedViews";

function readViewsMap(): SavedViewMap {
    if (typeof window === "undefined") return {};
    try {
        const raw = localStorage.getItem(SAVED_VIEWS_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

export function getSavedViews(): SavedView[] {
    const map = readViewsMap();
    return Object.values(map);
}

function updateViewsMap(updater: (map: SavedViewMap) => void) {
    if (typeof window === "undefined") return;
    const map = readViewsMap();
    updater(map);
    localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(map));
}

export function saveView(view: SavedView) {
    updateViewsMap(map => { map[view.name] = view; });
}

export function deleteView(name: string) {
    updateViewsMap(map => { delete map[name]; });
}

// Mapping for MongoDB operators only (keys are left as-is for better LZ-String compression)
const COMPRESS_MAP: Record<string, string> = {
    // MongoDB operators
    '$eq': 'e',
    '$ne': 'ne',
    '$regex': 'r',
    '$gt': 'g',
    '$gte': 'ge',
    '$lt': 'l',
    '$lte': 'le',
    '$in': 'i',
    '$exists': 'x'
};

const DECOMPRESS_MAP: Record<string, string> = Object.fromEntries(
    Object.entries(COMPRESS_MAP).map(([k, v]) => [v, k])
);

function compressObject(obj: unknown): unknown {
    if (obj === null || typeof obj !== 'object') {
        return COMPRESS_MAP[obj as string] || obj;
    }
    
    if (Array.isArray(obj)) {
        return obj.map(compressObject);
    }
    
    const compressed: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
        const compressedKey = COMPRESS_MAP[key] || key;
        compressed[compressedKey] = compressObject(value);
    }
    return compressed;
}

function decompressObject(obj: unknown): unknown {
    if (obj === null || typeof obj !== 'object') {
        return DECOMPRESS_MAP[obj as string] || obj;
    }
    
    if (Array.isArray(obj)) {
        return obj.map(decompressObject);
    }
    
    const decompressed: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
        const decompressedKey = DECOMPRESS_MAP[key] || key;
        decompressed[decompressedKey] = decompressObject(value);
    }
    return decompressed;
}

export function encodeFilterToUrl(filter: ProductQuery["filter"], columns: string[], searchParams: URLSearchParams, sort?: InternalQuerySort, attributeMap?: Record<string, { name: string; type: string }>) {
    // Limit columns and filter rules to prevent URL bloat
    const limitedColumns = columns.slice(0, 30);
    const limitedFilter = filter ? Object.fromEntries(
        Object.entries(filter).slice(0, 30)
    ) : filter;
    
    // Only include metadata that's actually needed
    const columnMetadata: Record<string, { name: string; type: string }> = {};
    if (attributeMap) {
        limitedColumns.forEach(col => {
            if (attributeMap[col]) {
                columnMetadata[col] = {
                    name: attributeMap[col].name,
                    type: attributeMap[col].type
                };
            }
        });
    }
    
    // Build minimal state object (keeping original property names)
    const state: Record<string, unknown> = {};
    if (limitedFilter && Object.keys(limitedFilter).length > 0) {
        state.filter = compressObject(limitedFilter); // Only compress operators
    }
    if (limitedColumns && limitedColumns.length > 0) {
        state.columns = limitedColumns;
    }
    if (sort) {
        state.sort = sort;
    }
    if (Object.keys(columnMetadata).length > 0) {
        state.columnMetadata = columnMetadata;
    }
    
    const raw = JSON.stringify(state);
    const encoded = LZString.compressToEncodedURIComponent(raw);
    
    searchParams.set("s", encoded);
    searchParams.delete("state");
}

export function decodeFilterFromUrl(searchParams: URLSearchParams): {
    filter?: ProductQuery["filter"];
    columns?: string[];
    sort?: InternalQuerySort;
    columnMetadata?: Record<string, { name: string; type: string }>;
} {
    const encoded = searchParams.get("s");
    if (encoded) {
        try {
            const raw = LZString.decompressFromEncodedURIComponent(encoded);
            if (raw) {
                const state = JSON.parse(raw);
                // Decompress operators in filter if present
                if (state.filter) {
                    state.filter = decompressObject(state.filter);
                }
                return state;
            }
        } catch {
            // If decompression fails, return empty state
        }
    }
    
    // No valid compressed state found
    return {};
}