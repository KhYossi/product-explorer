'use client';

import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {
    decodeFilterFromUrl,
    deleteView,
    encodeFilterToUrl,
    fetchAttributes,
    fetchProducts,
    getSavedViews,
    saveView
} from "./utils/api";
import type {Product} from "./types/product";
import type {SupplierAttribute} from "./types/attribute";
import type {ProductQuery} from "./types/query-engine/product";
import type {InternalFilterValue} from "./types/query-engine/common";

const DEFAULT_LIMIT = 100;

type FilterRule = {
    key: string; // field name: skuId or attribute key under attributes
    operator: "$eq" | "$regex" | "$gt" | "$gte" | "$lt" | "$lte";
    value: string;
};

function buildQuery(filterRules: FilterRule[], searchSku: string, offset: number, limit: number): ProductQuery {
    const filter: ProductQuery["filter"] = {};

    if (searchSku) {
        filter.skuId = {$regex: searchSku};
    }

    // Group attribute filters under attributes
    const attributesFilter: Record<string, InternalFilterValue> = {};
    for (const rule of filterRules) {
        if (!rule.key) continue;
        // operators map to values; try to coerce numeric when operator is numeric
        let val: string | number = rule.value;
        if (["$gt", "$gte", "$lt", "$lte"].includes(rule.operator)) {
            const num = Number(rule.value);
            if (!Number.isNaN(num)) val = num;
        }
        attributesFilter[rule.key] = {[rule.operator]: val} as InternalFilterValue;
    }
    if (Object.keys(attributesFilter).length) {
        filter.attributes = attributesFilter;
    }

    return {
        filter: Object.keys(filter).length ? filter : undefined,
        pagination: {offset, limit},
    };
}

function formatCell(val: unknown): string {
    if (val == null) return "";
    if (Array.isArray(val)) return val.map((v) => String(v)).join(", ");
    if (typeof val === "object") {
        const obj = val as Record<string, unknown>;
        if ("value" in obj || "unit" in obj) {
            const v = obj.value ?? "";
            const u = obj.unit ?? "";
            return String(v) + (u ? ` ${String(u)}` : "");
        }
        try {
            return JSON.stringify(val);
        } catch {
            return String(val as unknown as string);
        }
    }
    return String(val);
}

export default function Home() {
    const [attributes, setAttributes] = useState<SupplierAttribute[]>([]);
    const [columns, setColumns] = useState<string[]>(["name", "brand"]);
    const [rules, setRules] = useState<FilterRule[]>([]);
    const [searchSku, setSearchSku] = useState("");
    const [products, setProducts] = useState<Product[]>([]);
    const [total, setTotal] = useState(0);
    const [offset, setOffset] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(false);
    const listRef = useRef<HTMLDivElement | null>(null);

    const limit = DEFAULT_LIMIT;

    // Load attributes (only first 300 for UI)
    useEffect(() => {
        let aborted = false;
        fetchAttributes({pagination: {offset: 0, limit: 300}})
            .then((res) => {
                if (!aborted) setAttributes(res.data);
            })
            .catch((e) => console.error(e));
        return () => {
            aborted = true;
        };
    }, []);

    // Initialize from URL state
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const state = decodeFilterFromUrl(params);
        if (state.filter) {
            const attr = state.filter.attributes as Record<string, InternalFilterValue> | undefined;
            const initRules: FilterRule[] = [];
            if (attr) {
                for (const [k, v] of Object.entries(attr)) {
                    const ops = Object.keys(v) as (keyof InternalFilterValue)[];
                    if (ops.length > 0) {
                        const op = ops[0] as FilterRule["operator"];
                        const value = (v as InternalFilterValue)[op];
                        initRules.push({
                            key: k,
                            operator: op,
                            value: String(value as string | number | boolean | null)
                        });
                    }
                }
            }
            setRules(initRules);
            const sku = state.filter.skuId;
            if (sku && typeof sku === "object" && "$regex" in sku && typeof (sku as InternalFilterValue).$regex === "string") {
                setSearchSku((sku as InternalFilterValue).$regex as string);
            }
        }
        if (state.columns) setColumns(state.columns);
    }, []);

    const availableAttributeKeys = useMemo(() => attributes.map((a) => a.key), [attributes]);
    const keyToName = useMemo(() => {
        const map: Record<string, string> = {};
        for (const a of attributes) map[a.key] = a.name;
        return map;
    }, [attributes]);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const query = buildQuery(rules, searchSku, offset, limit);
            const res = await fetchProducts(query);
            setProducts(res.data);
            setTotal(res.total);
            setHasMore(res.pagination?.hasMore ?? (offset + limit < res.total));
            // update URL for shareable state
            const params = new URLSearchParams(window.location.search);
            encodeFilterToUrl(query.filter || {}, columns, params);
            const url = `${window.location.pathname}?${params.toString()}`;
            window.history.replaceState({}, "", url);
        } catch (e: unknown) {
            console.error(e);
            const msg = e && typeof e === "object" && "message" in e ? String((e as {
                message?: unknown
            }).message) : "Failed to load products";
            setError(msg);
        } finally {
            setLoading(false);
        }
    }, [rules, searchSku, offset, limit, columns]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    async function loadMore() {
        if (loading || !hasMore) return;
        setLoading(true);
        setError(null);
        try {
            const nextOffset = products.length;
            const query = buildQuery(rules, searchSku, nextOffset, limit);
            const res = await fetchProducts(query);
            setProducts((prev) => [...prev, ...res.data]);
            setTotal(res.total);
            setHasMore(res.pagination?.hasMore ?? (nextOffset + res.data.length < res.total));
        } catch (e: unknown) {
            console.error(e);
            const msg = e && typeof e === "object" && "message" in e ? String((e as {
                message?: unknown
            }).message) : "Failed to load products";
            setError(msg);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        const el = listRef.current;
        if (!el) return;
        const onScroll = () => {
            const threshold = 200;
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - threshold) {
                void loadMore();
            }
        };
        el.addEventListener("scroll", onScroll);
        return () => {
            el.removeEventListener("scroll", onScroll);
        };
    }, [listRef, loadMore]);

    const totalPages = Math.ceil(total / limit) || 1;
    const currentPage = Math.floor(offset / limit) + 1;

    function addRule() {
        setRules((prevRules) => [...prevRules, {key: "", operator: "$eq", value: ""}]);
    }

    function updateRule(idx: number, patch: Partial<FilterRule>) {
        setRules((prevRules) => prevRules.map((rule, i) => (i === idx ? {...rule, ...patch} : rule)));
    }

    function removeRule(idx: number) {
        setRules((prevRules) => prevRules.filter((_, i) => i !== idx));
    }

    function toggleColumn(key: string) {
        setColumns((prevColumns) => (prevColumns.includes(key) ? prevColumns.filter((x) => x !== key) : [...prevColumns, key]));
    }

    function resetFilters() {
        setRules([]);
        setSearchSku("");
        setOffset(0);
    }

    function saveCurrentView() {
        const name = prompt("Name this view:");
        if (!name) return;
        const query = buildQuery(rules, searchSku, offset, limit);
        saveView({name, filter: query.filter || {}, columns});
    }

    const savedViews = getSavedViews();

    return (
        <main>
            <h1 className="text-2xl font-bold mb-4">Trustana Product Explorer</h1>

            <section className="mb-4 grid grid-cols-1 gap-4">
                <div className="flex flex-wrap items-end gap-2">
                    <div>
                        <label htmlFor="search_sku" className="block text-sm">Search SKU</label>
                        <input id="search_sku" value={searchSku} onChange={(e) => {
                            setSearchSku(e.target.value);
                            setOffset(0);
                        }} placeholder="e.g. ABC" className="border rounded px-2 py-1 text-white"/>
                    </div>
                    <button onClick={addRule} className="px-3 py-2 border rounded">Add Attribute Filter</button>
                    <button onClick={() => {
                        setOffset(0);
                        fetchData();
                    }} className="px-3 py-2 bg-black text-white rounded">Apply
                    </button>
                    <button onClick={resetFilters} className="px-3 py-2 border rounded">Reset</button>
                    <button onClick={saveCurrentView} className="px-3 py-2 border rounded">Save View</button>
                </div>

                {rules.length > 0 && (
                    <div className="space-y-2">
                        {rules.map((rule, idx) => (
                            <div key={idx} className="flex flex-wrap items-center gap-2">
                                <div>
                                    <label className="block text-sm">Attribute</label>
                                    <input list="attrKeys" value={rule.key}
                                           onChange={(e) => updateRule(idx, {key: e.target.value})}
                                           placeholder="attribute"
                                           className="border rounded px-2 py-1 text-white w-64"/>
                                    <datalist id="attrKeys">
                                        {attributes.map((a) => (
                                            <option key={a.key} value={a.key} label={a.name}/>
                                        ))}
                                    </datalist>
                                </div>
                                <div>
                                    <label className="block text-sm">Operator</label>
                                    <select value={rule.operator}
                                            onChange={(e) => updateRule(idx, {operator: e.target.value as FilterRule["operator"]})}
                                            className="border rounded px-2 py-1 text-white">
                                        <option value="$eq">= (equals)</option>
                                        <option value="$regex">contains</option>
                                        <option value="$gt">&gt;</option>
                                        <option value="$gte">&gt;=</option>
                                        <option value="$lt">&lt;</option>
                                        <option value="$lte">&lt;=</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm">Value</label>
                                    <input value={rule.value} onChange={(e) => updateRule(idx, {value: e.target.value})}
                                           className="border rounded px-2 py-1 text-white"/>
                                </div>
                                <button onClick={() => removeRule(idx)} className="px-2 py-2 border rounded">Remove
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <div>
                    <label className="block text-sm">Columns</label>
                    <div className="flex flex-wrap gap-2">
                        {attributes.slice(0, 30).map((a) => (
                            <button key={a.key} onClick={() => toggleColumn(a.key)}
                                    className={`px-2 py-1 rounded border ${columns.includes(a.key) ? "bg-black text-white" : ""}`}>{a.name}</button>
                        ))}
                    </div>
                    <p className="text-xs mt-1">Showing base columns (skuId, createdAt, updatedAt) plus selected
                        attributes.</p>
                </div>

                <div>
                    <label className="block text-sm">Saved Views</label>
                    <div className="flex flex-wrap gap-2 items-center">
                        {savedViews.map((v) => (
                            <div key={v.name} className="flex items-center gap-2 border rounded px-2 py-1">
                                <button onClick={() => {
                                    setRules(() => {
                                        const attr = v.filter?.attributes as Record<string, InternalFilterValue> | undefined;
                                        const rr: FilterRule[] = [];
                                        if (attr) {
                                            for (const [k, fv] of Object.entries(attr)) {
                                                const ops = Object.keys(fv) as (keyof InternalFilterValue)[];
                                                if (ops.length > 0) {
                                                    const op = ops[0] as FilterRule["operator"];
                                                    const val = (fv as InternalFilterValue)[op];
                                                    rr.push({
                                                        key: k,
                                                        operator: op,
                                                        value: String(val as string | number | boolean | null)
                                                    });
                                                }
                                            }
                                        }
                                        setColumns(v.columns);
                                        const sku = v.filter?.skuId;
                                        if (sku && typeof sku === "object" && "$regex" in sku && typeof (sku as InternalFilterValue).$regex === "string") {
                                            setSearchSku((sku as InternalFilterValue).$regex as string);
                                        } else {
                                            setSearchSku("");
                                        }
                                        setOffset(0);
                                        return rr;
                                    });
                                }} className="underline">{v.name}</button>
                                <button onClick={() => {
                                    deleteView(v.name);
                                    location.reload();
                                }} aria-label={`Delete ${v.name}`}>&times;</button>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section ref={listRef} className="border rounded overflow-auto" style={{maxHeight: "70vh"}}>
                {error && (
                    <div className="p-2 bg-red-50 text-red-700">{error}</div>
                )}
                {loading ? (
                    <div className="p-4">Loading...</div>
                ) : (
                    <table className="w-full text-sm">
                        <thead>
                        <tr className="text-left border-b">
                            <th className="p-2">#</th>
                            <th className="p-2">SKU</th>
                            <th className="p-2">Created</th>
                            <th className="p-2">Updated</th>
                            {columns.map((c) => (
                                <th key={c} className="p-2">{keyToName[c] ?? c}</th>
                            ))}
                        </tr>
                        </thead>
                        <tbody>
                        {products.map((p, idx) => (
                            <tr key={p.id} className="border-b hover:bg-gray-50">
                                <td className="p-2">{offset + idx + 1}</td>
                                <td className="p-2">{p.skuId}</td>
                                <td className="p-2">{new Date(p.createdAt).toLocaleString()}</td>
                                <td className="p-2">{new Date(p.updatedAt).toLocaleString()}</td>
                                {columns.map((c) => {
                                    const attr = p.attributes.find((a) => a.key === c);
                                    return <td key={c} className="p-2">{formatCell(attr?.value)}</td>;
                                })}
                            </tr>
                        ))}
                        {!products.length && (
                            <tr>
                                <td colSpan={4 + columns.length} className="p-4 text-center">No products found</td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                )}
            </section>

            <section className="flex items-center justify-between mt-3">
                <div>
                    <span className="text-sm">Total: {total}</span>
                </div>
                <div className="flex items-center gap-2">
                    <button disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - limit))}
                            className="px-3 py-2 border rounded disabled:opacity-50">Prev
                    </button>
                    <span className="text-sm">Page {currentPage} / {totalPages}</span>
                    <button disabled={offset + limit >= total} onClick={() => setOffset((o) => o + limit)}
                            className="px-3 py-2 border rounded disabled:opacity-50">Next
                    </button>
                </div>
            </section>
        </main>
    );
}
