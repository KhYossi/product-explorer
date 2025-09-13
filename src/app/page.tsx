'use client';

import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {decodeFilterFromUrl, deleteView, encodeFilterToUrl, getSavedViews, saveView} from "./utils/api";
import type {InternalFilterValue, InternalQuerySort} from "./types/query-engine/common";
import type {ProductQuery} from "./types/query-engine/product";
import {AttributeFieldType} from "./enums/attribute";
import type {FilterRule} from "./types/ui";
import type {FilterPreset} from "./constants/filterPresets";
import {ensureAttributeKeys, upsertAttributes, useAttributeMap} from "./state/attributeStore";
import {useProducts} from "./hooks/useProducts";
import {useDebounce} from "./hooks/useDebounce";
import {ErrorBoundary} from "./components/ErrorBoundary";
import {useCommonErrorNotifications, useErrorNotification} from "./hooks/useErrorNotification";
import {ThemeToggle} from "./components/ThemeToggle";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import FilterPresets from "@/app/components/FilterPresets";
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import FilterBuilder from "@/app/components/FilterBuilder";
import {Button} from "@/components/ui/button";
import ColumnSelector from "@/app/components/ColumnSelector";
import SavedViews from "@/app/components/SavedViews";
import ProductTable from "@/app/components/ProductTable";
import PaginationControls from "@/app/components/PaginationControls";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";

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
    // Ensure filterRules is iterable
    const safeFilterRules = Array.isArray(filterRules) ? filterRules : [];
    for (const rule of safeFilterRules) {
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


const Home = React.memo(() => {
    const [columns, setColumns] = useState<string[]>(["name", "brand"]);
    const [rules, setRules] = useState<FilterRule[]>([]);
    const [searchSku, setSearchSku] = useState("");
    const debouncedSearchSku = useDebounce(searchSku, 500); // Debounce SKU search
    const [offset, setOffset] = useState(0);
    const [sort, setSort] = useState<InternalQuerySort | undefined>(undefined);
    const [saveDialogOpen, setSaveDialogOpen] = useState(false);
    const [viewName, setViewName] = useState("");
    const [savedViews, setSavedViews] = useState(() => getSavedViews());
    const listRef = useRef<HTMLDivElement>(null!);

    const limit = DEFAULT_LIMIT;
    const attributeMap = useAttributeMap();
    const {notifyError, notifySuccess} = useErrorNotification();
    const {notifyNetworkError, notifyServerError} = useCommonErrorNotifications();

    // Create a debounced version of rule updates for the query
    const debouncedRules = useDebounce(rules, 400);

    // Build query for React Query with debounced values
    const query = useMemo(() => {
        // Ensure debouncedRules is always an array to prevent iteration errors
        const safeRules = debouncedRules || rules || [];
        return buildQuery(safeRules, debouncedSearchSku, offset, limit, sort);
    }, [debouncedRules, rules, debouncedSearchSku, offset, limit, sort]);

    // Use React Query for data fetching with enabled check to prevent premature calls
    const {data, isLoading, error, isError} = useProducts({
        query,
        enabled: true, // Always enabled since query is stable
        onError: (error) => {
            const message = error.message.toLowerCase();

            if (message.includes('network') || message.includes('fetch failed')) {
                notifyNetworkError();
            } else if (message.includes('500') || message.includes('server')) {
                notifyServerError();
            } else {
                notifyError(error, {
                    description: 'Failed to load products. Please try again.',
                    action: {
                        label: 'Retry',
                        onClick: () => window.location.reload(),
                    }
                });
            }
        }
    });

    // Extract products and total from React Query result
    const products = data?.data || [];
    const total = data?.total || 0;

    // Ensure attribute metadata for selected columns and referenced rule keys
    useEffect(() => {
        const keys = Array.from(new Set([
            ...columns,
            ...rules.map((r) => r.key).filter((k): k is string => Boolean(k))
        ]));
        if (keys.length > 0) {
            ensureAttributeKeys(keys).catch(console.error);
        }
    }, [columns, rules]);

    // Initialize from URL state and inject column metadata (run only once)
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const state = decodeFilterFromUrl(params);

        // If we have column metadata in the URL, inject it into the attribute store
        if (state.columnMetadata) {
            const attributes = Object.entries(state.columnMetadata).map(([key, meta]) => ({
                key,
                name: meta.name,
                type: meta.type,
                updatedAt: new Date().toISOString() // Use current timestamp
            }));
            upsertAttributes(attributes);
        }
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

    // Update URL immediately when filters, columns, or sort changes
    useEffect(() => {
        // Always update URL when state changes (including empty filter states)
        const params = new URLSearchParams(window.location.search);
        const attributeMetadata = Object.fromEntries(
            Object.entries(attributeMap).map(([key, attr]) => [key, {name: attr.name, type: attr.type}])
        );
        encodeFilterToUrl(query.filter || {}, columns, params, sort, attributeMetadata);

        // Clear URL if no filters, columns are default, and no sort
        const hasFilters = query.filter && (Object.keys(query.filter).length > 0 || searchSku);
        const hasCustomColumns = columns.length !== 2 || !columns.includes('name') || !columns.includes('brand');
        const hasSort = sort !== undefined;

        if (!hasFilters && !hasCustomColumns && !hasSort) {
            // Clear all URL parameters when back to default state
            window.history.replaceState({}, "", window.location.pathname);
        } else {
            const url = `${window.location.pathname}?${params.toString()}`;
            window.history.replaceState({}, "", url);
        }
    }, [query, columns, sort, attributeMap, searchSku]);

    const keyToName = useMemo(() => {
        const map: Record<string, string> = {};
        for (const k of columns) {
            const a = attributeMap[k];
            // Provide the attribute name if available, otherwise use a formatted version of the key
            map[k] = a?.name || k.charAt(0).toUpperCase() + k.slice(1).replace(/([A-Z])/g, ' $1');
        }
        return map;
    }, [attributeMap, columns]);

    const keyToType = useMemo(() => {
        const map: Record<string, AttributeFieldType> = {};
        for (const k of columns) {
            const a = attributeMap[k];
            // Provide the attribute type if available, otherwise default to TEXT
            map[k] = a?.type || AttributeFieldType.TEXT;
        }
        return map;
    }, [attributeMap, columns]);

    const totalPages = useMemo(() => Math.ceil(total / limit) || 1, [total, limit]);
    const currentPage = useMemo(() => Math.floor(offset / limit) + 1, [offset, limit]);

    const addRule = useCallback(() => {
        setRules((prevRules) => [...prevRules, {key: "", operator: "$eq", value: ""}]);
    }, []);

    const updateRule = useCallback((idx: number, patch: Partial<FilterRule>) => {
        setRules((prevRules) => prevRules.map((rule, i) => (i === idx ? {...rule, ...patch} : rule)));
    }, []);


    const removeRule = useCallback((idx: number) => {
        setRules((prevRules) => prevRules.filter((_, i) => i !== idx));
    }, []);

    const toggleColumn = useCallback((key: string) => {
        setColumns((prevColumns) => (prevColumns.includes(key) ? prevColumns.filter((x) => x !== key) : [...prevColumns, key]));
    }, []);

    const resetFilters = useCallback(() => {
        setRules([]);
        setSearchSku("");
        setOffset(0);
    }, []);

    const handleOpenSaveDialog = useCallback(() => {
        setSaveDialogOpen(true);
        setViewName("");
    }, []);

    const handleSaveView = useCallback(async () => {
        if (!viewName.trim()) return;

        try {
            const query = buildQuery(rules, searchSku, offset, limit);
            const newView = {name: viewName.trim(), filter: query.filter || {}, columns};
            await saveView(newView);

            setSaveDialogOpen(false);
            setViewName("");

            // Update the saved views state without reloading
            setSavedViews(getSavedViews());

            notifySuccess('View saved successfully', {
                description: `"${viewName.trim()}" has been saved to your views.`,
            });
        } catch (error) {
            notifyError(error instanceof Error ? error : new Error('Failed to save view'), {
                description: 'Could not save your view. Please try again.',
                action: {
                    label: 'Retry',
                    onClick: () => handleSaveView(),
                }
            });
        }
    }, [viewName, rules, searchSku, offset, limit, columns, notifySuccess, notifyError]);

    const handleCancelSave = useCallback(() => {
        setSaveDialogOpen(false);
        setViewName("");
    }, []);

    const applyPreset = useCallback(async (preset: FilterPreset) => {
        setRules(preset.rules);
        setSearchSku(preset.searchSku || "");
        const newColumns = preset.columns || ["name", "brand"];
        setColumns(newColumns);
        setOffset(0);

        // Ensure attribute metadata is loaded for the preset columns
        try {
            await ensureAttributeKeys(newColumns);
        } catch (error) {
            console.warn('Failed to load attribute metadata for preset columns:', error);
        }
    }, []);

    const handlePrevPage = useCallback(() => {
        const next = Math.max(0, offset - limit);
        setOffset(next);
    }, [offset, limit]);

    const handleNextPage = useCallback(() => {
        const next = offset + limit;
        setOffset(next);
    }, [offset, limit]);

    const handleRemoveColumn = useCallback((key: string) => {
        setColumns((prev) => prev.filter((x) => x !== key));
    }, []);

    const handleChangeSort = useCallback((s: InternalQuerySort | undefined) => {
        setSort(s);
    }, []);


    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Trustana Product Explorer</h1>
                    <p className="text-muted-foreground">Filter and explore product data with advanced query
                        capabilities</p>
                </div>
                <ThemeToggle/>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-6">
                    <ErrorBoundary level="section" resetKeys={[searchSku]}>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Quick Filters</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <ErrorBoundary level="component">
                                    <FilterPresets onApplyPreset={applyPreset}/>
                                </ErrorBoundary>

                                <div className="space-y-2">
                                    <Label htmlFor="search_sku">Search SKU</Label>
                                    <Input
                                        id="search_sku"
                                        value={searchSku}
                                        onChange={(e) => {
                                            setSearchSku(e.target.value);
                                            setOffset(0);
                                        }}
                                        placeholder="e.g. ABC123"
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </ErrorBoundary>

                    <ErrorBoundary level="section" resetKeys={[rules.length]}>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Advanced Filters</CardTitle>
                                <CardDescription>Build complex filter expressions</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <ErrorBoundary level="component" resetKeys={[rules]}>
                                    <FilterBuilder
                                        rules={rules}
                                        onAddRule={addRule}
                                        onUpdateRule={updateRule}
                                        onRemoveRule={removeRule}
                                    />
                                </ErrorBoundary>

                                <div className="flex gap-2 pt-2 border-t">
                                    <Button onClick={resetFilters} variant="outline" size="sm">
                                        Reset All Filters
                                    </Button>
                                    <Button onClick={handleOpenSaveDialog} variant="outline" size="sm">
                                        Save Current View
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </ErrorBoundary>

                    <ErrorBoundary level="section" resetKeys={[columns]}>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Column Configuration</CardTitle>
                                <CardDescription>Select which product attributes to display</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ColumnSelector columns={columns} onToggleColumn={toggleColumn}/>
                            </CardContent>
                        </Card>
                    </ErrorBoundary>

                    {savedViews.length > 0 && (
                        <ErrorBoundary level="section" resetKeys={[savedViews.length]}>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg">Saved Views</CardTitle>
                                    <CardDescription>Quickly load previously saved filter
                                        configurations</CardDescription>
                                </CardHeader>
                                <CardContent>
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
                                                if (sku && typeof sku === "object" && "$regex" in sku) {
                                                    setSearchSku(sku.$regex as string);
                                                } else {
                                                    setSearchSku("");
                                                }
                                                setOffset(0);
                                                return rr;
                                            });
                                        }}
                                        onDelete={(name) => {
                                            deleteView(name);
                                            setSavedViews(getSavedViews());
                                        }}
                                    />
                                </CardContent>
                            </Card>
                        </ErrorBoundary>
                    )}
                </div>

                <div className="lg:col-span-2 space-y-6">
                    <ErrorBoundary level="section" resetKeys={[query, offset, sort]}>
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Product Results</CardTitle>
                                <CardDescription>
                                    {isLoading ? "Loading..." : `Showing ${products.length} of ${total} products`}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                <ProductTable
                                    listRef={listRef}
                                    error={isError ? String(error) : null}
                                    loading={isLoading}
                                    products={products}
                                    columns={columns}
                                    keyToName={keyToName}
                                    keyToType={keyToType}
                                    offset={offset}
                                    onRemoveColumn={handleRemoveColumn}
                                    sort={sort}
                                    onChangeSort={handleChangeSort}
                                />
                            </CardContent>
                        </Card>
                    </ErrorBoundary>

                    <ErrorBoundary level="component" resetKeys={[offset, total]}>
                        <PaginationControls
                            offset={offset}
                            total={total}
                            limit={limit}
                            currentPage={currentPage}
                            totalPages={totalPages}
                            onPrev={handlePrevPage}
                            onNext={handleNextPage}
                        />
                    </ErrorBoundary>
                </div>
            </div>

            {/* Save View Dialog */}
            <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Save Current View</DialogTitle>
                        <DialogDescription>
                            Give your current filter configuration a name so you can easily access it later.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="view-name">View Name</Label>
                            <Input
                                id="view-name"
                                placeholder="e.g. High Value Products"
                                value={viewName}
                                onChange={(e) => setViewName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && viewName.trim()) {
                                        handleSaveView();
                                    }
                                    if (e.key === 'Escape') {
                                        handleCancelSave();
                                    }
                                }}
                                autoFocus
                            />
                        </div>

                        <div className="text-sm text-muted-foreground space-y-1">
                            <p>This will save:</p>
                            <ul className="ml-4 space-y-1 list-disc">
                                <li>{rules.length} filter rule{rules.length !== 1 ? 's' : ''}</li>
                                {searchSku && <li>SKU search: &quot;{searchSku}&quot;</li>}
                                <li>{columns.length} selected column{columns.length !== 1 ? 's' : ''}</li>
                            </ul>
                        </div>
                    </div>
                    <DialogFooter className="flex gap-2">
                        <Button variant="outline" onClick={handleCancelSave}>
                            Cancel
                        </Button>
                        <Button onClick={handleSaveView} disabled={!viewName.trim()}>
                            Save View
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
});

Home.displayName = "Home";

export default Home;
