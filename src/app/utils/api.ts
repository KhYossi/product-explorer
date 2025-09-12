import {Product} from "../types/product";
import {SupplierAttribute} from "../types/attribute";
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
    } catch (e) {
        // ignore if crypto unsupported
    }
    return {
        ...init,
        headers,
    };
}

async function handleResponse<T>(res: Response): Promise<T> {
    if (!res.ok) {
        let details: unknown = undefined;
        try {
            const text = await res.text();
            try {
                details = text ? JSON.parse(text) : undefined;
            } catch {
                details = text;
            }
        } catch (err) {
            // swallow parse errors, keep details undefined
            details = undefined;
        }

        let message = res.statusText || "Request failed";
        if (details && typeof details === "object" && "error" in details) {
            const maybe = (details as { error?: unknown }).error;
            if (typeof maybe === "string" && maybe) message = maybe;
        }

        const err: ApiError = {
            status: res.status,
            message,
            details,
        };
        throw err;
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
    } catch (e) {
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

import type { InternalQuerySort } from "../types/query-engine/common";

export function encodeFilterToUrl(filter: ProductQuery["filter"], columns: string[], searchParams: URLSearchParams, sort?: InternalQuerySort) {
    const state = {filter, columns, sort};
    const raw = JSON.stringify(state);
    searchParams.set("state", encodeURIComponent(raw));
}

export function decodeFilterFromUrl(searchParams: URLSearchParams): {
    filter?: ProductQuery["filter"];
    columns?: string[];
    sort?: InternalQuerySort;
} {
    const raw = searchParams.get("state");
    if (!raw) return {};
    try {
        return JSON.parse(decodeURIComponent(raw));
    } catch {
        return {};
    }
}
