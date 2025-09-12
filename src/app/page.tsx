'use client';

import {useEffect, useMemo, useRef, useState} from "react";
import {
    decodeFilterFromUrl,
    deleteView,
    encodeFilterToUrl,
    fetchProducts,
    getSavedViews,
    saveView
} from "./utils/api";
import type {Product} from "./types/product";
import type {ProductQuery} from "./types/query-engine/product";
import type {InternalFilterValue, InternalQuerySort} from "./types/query-engine/common";
import { AttributeFieldType } from "./enums/attribute";
import ColumnSelector from "./components/ColumnSelector";
import FilterBuilder from "./components/FilterBuilder";
import SavedViews from "./components/SavedViews";
import ProductTable from "./components/ProductTable";
import PaginationControls from "./components/PaginationControls";
import type { FilterRule } from "./types/ui";
import { useAttributeMap, ensureAttributeKeys } from "./state/attributeStore";

const DEFAULT_LIMIT = 100;


function parsePrimitive(input: string): string | number | boolean | null {
    const trimmed = input.trim();
    if (/^(true|false)$/i.test(trimmed)) return trimmed.toLowerCase() === "true";
    if (/^null$/i.test(trimmed)) return null;
    const num = Number(trimmed);
    if (!Number.isNaN(num) && trimmed !== "") return num;
    return trimmed;
}

function buildQuery(filterRules: FilterRule[], searchSku: string, offset: number, limit: number, sort?: InternalQuerySort): ProductQuery {
    const filter: ProductQuery["filter"] = {};

    if (searchSku) {
        filter.skuId = {$regex: searchSku};
    }

    // Group attribute filters under attributes
    const attributesFilter: Record<string, InternalFilterValue> = {};
    for (const rule of filterRules) {
        if (!rule.key) continue;
        const op = rule.operator;
        let val: unknown = rule.value;
        if (["$gt", "$gte", "$lt", "$lte"].includes(op)) {
            const num = Number(rule.value);
            if (!Number.isNaN(num)) val = num;
        } else if (op === "$in") {
            const parts = rule.value.split(",").map((s) => s.trim()).filter(Boolean).map(parsePrimitive);
            val = parts as (string | number | boolean | null)[];
        } else if (op === "$exists") {
            const t = rule.value.trim().toLowerCase();
            val = t === "true" || t === "1" || t === "yes";
        } else if (op === "$eq" || op === "$ne") {
            val = parsePrimitive(rule.value);
        } else if (op === "$regex") {
            val = rule.value;
        }
        attributesFilter[rule.key] = {[op]: val} as InternalFilterValue;
    }
    if (Object.keys(attributesFilter).length) {
        filter.attributes = attributesFilter;
    }

    return {
        filter: Object.keys(filter).length ? filter : undefined,
        sort,
        pagination: {offset, limit},
    };
}


export default function Home() {
    const [columns, setColumns] = useState<string[]>(["name", "brand"]);
    const [rules, setRules] = useState<FilterRule[]>([]);
    const [searchSku, setSearchSku] = useState("");
    const [products, setProducts] = useState<Product[]>([]);
    const [total, setTotal] = useState(0);
    const [offset, setOffset] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sort, setSort] = useState<InternalQuerySort | undefined>(undefined);
    const listRef = useRef<HTMLDivElement | null>(null);

    const limit = DEFAULT_LIMIT;

    const attributeMap = useAttributeMap();

    // Ensure attribute metadata for selected columns and referenced rule keys
    useEffect(() => {
        const keys = Array.from(new Set([
            ...columns,
            ...rules.map((r) => r.key).filter((k): k is string => Boolean(k))
        ]));
        void ensureAttributeKeys(keys);
    }, [columns, rules]);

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
                        const raw = (v as InternalFilterValue)[op];
                        let value: string = "";
                        if (op === "$in" && Array.isArray(raw)) {
                            value = raw.map((x) => String(x as string | number | boolean | null)).join(",");
                        } else {
                            value = String(raw as string | number | boolean | null);
                        }
                        initRules.push({
                            key: k,
                            operator: op,
                            value,
                        });
                    }
                }
            }
            setRules(initRules);
            const sku = state.filter.skuId;
            if (sku && typeof sku === "object" && "$regex" in sku) {
                setSearchSku(sku.$regex as string);
            }
        }
        if (state.columns) setColumns(state.columns);
        if (state.sort) setSort(state.sort);
    }, []);

    const keyToName = useMemo(() => {
        const map: Record<string, string> = {};
        for (const k of columns) {
            const a = attributeMap[k];
            if (a) map[k] = a.name;
        }
        return map;
    }, [attributeMap, columns]);
    const keyToType = useMemo(() => {
        const map: Record<string, AttributeFieldType> = {};
        for (const k of columns) {
            const a = attributeMap[k];
            if (a) map[k] = a.type;
        }
        return map;
    }, [attributeMap, columns]);

    async function fetchData(overrideOffset?: number) {
        setLoading(true);
        setError(null);
        const useOffset = overrideOffset ?? offset;
        try {
            const query = buildQuery(rules, searchSku, useOffset, limit, sort);
            const res = await fetchProducts(query);
            setProducts(res.data);
            setTotal(res.total);
            setOffset(useOffset);
            // update URL for shareable state
            const params = new URLSearchParams(window.location.search);
            encodeFilterToUrl(query.filter || {}, columns, params, sort);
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
    }

    useEffect(() => {
        // initial load
        void fetchData(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);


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
                </div>

                <FilterBuilder
                    rules={rules}
                    onAddRule={addRule}
                    onUpdateRule={updateRule}
                    onRemoveRule={removeRule}
                />

                <ColumnSelector columns={columns} onToggleColumn={toggleColumn} />

                <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => { void fetchData(0); }} className="px-3 py-2 bg-black text-white rounded">Apply</button>
                    <button onClick={resetFilters} className="px-3 py-2 border rounded">Reset</button>
                    <button onClick={saveCurrentView} className="px-3 py-2 border rounded">Save View</button>
                </div>

                <SavedViews
                    views={savedViews}
                    onApply={(v) => {
                        setRules(() => {
                            const attr = v.filter?.attributes as Record<string, InternalFilterValue> | undefined;
                            const rr: FilterRule[] = [];
                            if (attr) {
                                for (const [k, fv] of Object.entries(attr)) {
                                    const ops = Object.keys(fv) as (keyof InternalFilterValue)[];
                                    if (ops.length > 0) {
                                        const op = ops[0] as FilterRule["operator"];
                                        const val = (fv as InternalFilterValue)[op];
                                        rr.push({ key: k, operator: op, value: String(val as string | number | boolean | null) });
                                    }
                                }
                            }
                            setColumns(v.columns);
                            const sku = v.filter?.skuId;
                            if (sku && typeof sku === "object" && "$regex" in sku) {
                                setSearchSku(sku.$regex as string);
                            } else {
                                setSearchSku("");
                            }
                            setOffset(0);
                            return rr;
                        });
                    }}
                    onDelete={(name) => { deleteView(name); location.reload(); }}
                />
            </section>

            <ProductTable
                listRef={listRef}
                error={error}
                loading={loading}
                products={products}
                columns={columns}
                keyToName={keyToName}
                keyToType={keyToType}
                offset={offset}
                onRemoveColumn={(key) => setColumns((prev) => prev.filter((x) => x !== key))}
                sort={sort}
                onChangeSort={(s) => {
                    setSort(s);
                    void fetchData(offset);
                }}
            />

            <PaginationControls
                offset={offset}
                total={total}
                limit={limit}
                currentPage={currentPage}
                totalPages={totalPages}
                onPrev={() => {
                    const next = Math.max(0, offset - limit);
                    void fetchData(next);
                }}
                onNext={() => {
                    const next = offset + limit;
                    void fetchData(next);
                }}
            />
        </main>
    );
}
