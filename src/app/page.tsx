/**
 * Main Application Component - Trustana Product Explorer (With State Management)
 *
 * This demonstrates how the main component becomes much cleaner and more focused
 * when using proper state management. Compare this to the current page.tsx to see
 * the benefits of centralized state management.
 *
 * Benefits of this approach:
 * - Reduced from 15+ useState calls to just 2 hooks
 * - No prop drilling - components get state directly from context
 * - Cleaner separation of concerns
 * - More predictable data flow
 * - Easier testing and debugging
 * - Better performance with selective subscriptions
 */

'use client';

import React, {useMemo} from "react";
import {buildProductQuery} from "./utils/queryBuilder";
import {useProducts} from "./hooks/useProducts";
import {useDebounce} from "./hooks/useDebounce";
import {useCommonErrorNotifications, useErrorNotification} from "./hooks/useErrorNotification";
import {useAttributeMap} from "./state/attributeStore";
import {DEBOUNCE_DELAYS} from "./constants/app";
import {AttributeFieldType} from "./enums/attribute";
import type {Product} from "./types/product";

// State Management Imports
import {FilterStateProvider, useFilterState} from "./providers/FilterStateProvider";
import {useFilterSync} from "./hooks/useFilterSync";

// UI Components
import {ThemeToggle} from "./components/ThemeToggle";
import {ControlsSection} from "@/app/components/sections/ControlsSection";
import {ResultsSection} from "@/app/components/sections/ResultsSection";
import {SavedViewsSection} from "@/app/components/sections/SavedViewsSection";
import {SaveViewDialog} from "@/app/components/dialogs/SaveViewDialog";

/**
 * Main App Logic Component (inside provider)
 */
const AppContent: React.FC = () => {
    // State Management - Much cleaner!
    const {state, dispatch, actions} = useFilterState();
    const {handleSaveView, handleApplyView, handleDeleteView, handleApplyPreset} = useFilterSync();

    // External hooks
    const attributeMap = useAttributeMap();
    const {notifyError, notifySuccess} = useErrorNotification();
    const {notifyNetworkError, notifyServerError} = useCommonErrorNotifications();

    // Debounced values for API calls
    const debouncedSearchSku = useDebounce(state.searchSku, DEBOUNCE_DELAYS.SKU_SEARCH);
    const debouncedRules = useDebounce(state.rules, DEBOUNCE_DELAYS.FILTER_RULES);

    // Build query for React Query
    const query = useMemo(() => {
        const safeRules = debouncedRules || state.rules || [];
        return buildProductQuery(safeRules, debouncedSearchSku, state.offset, state.limit, state.sort);
    }, [debouncedRules, state.rules, debouncedSearchSku, state.offset, state.limit, state.sort]);

    // Data fetching
    const {data, isLoading, error, isError} = useProducts({
        query,
        enabled: true,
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

    // Extract data
    const products = (data as { data?: Product[]; total?: number } | undefined)?.data || [];
    const total = (data as { data?: Product[]; total?: number } | undefined)?.total || 0;

    // Computed values for UI
    const keyToName = useMemo(() => {
        const map: Record<string, string> = {};
        for (const k of state.columns) {
            const a = attributeMap[k];
            map[k] = a?.name || k.charAt(0).toUpperCase() + k.slice(1).replace(/([A-Z])/g, ' $1');
        }
        return map;
    }, [attributeMap, state.columns]);

    const keyToType = useMemo(() => {
        const map: Record<string, AttributeFieldType> = {};
        for (const k of state.columns) {
            const a = attributeMap[k];
            map[k] = a?.type || AttributeFieldType.TEXT;
        }
        return map;
    }, [attributeMap, state.columns]);

    // Enhanced save handler with notifications
    const handleSaveWithNotification = async () => {
        const success = await handleSaveView();
        if (success) {
            notifySuccess('View saved successfully', {
                description: `"${state.viewName}" has been saved to your views.`,
            });
        } else {
            notifyError(new Error('Failed to save view'), {
                description: 'Could not save your view. Please try again.',
                action: {
                    label: 'Retry',
                    onClick: handleSaveWithNotification,
                }
            });
        }
    };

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
                    <ControlsSection
                        searchSku={state.searchSku}
                        onSearchSkuChange={(value) => dispatch({type: 'SET_SEARCH_SKU', payload: value})}
                        rules={state.rules}
                        onAddRule={actions.addRule}
                        onUpdateRule={actions.updateRule}
                        onRemoveRule={actions.removeRule}
                        onApplyPreset={handleApplyPreset}
                        columns={state.columns}
                        onToggleColumn={actions.toggleColumn}
                        onOpenSaveDialog={actions.openSaveDialog}
                        onResetFilters={actions.resetFilters}
                        totalFilters={state.rules.length}
                    />

                    {state.savedViews.length > 0 && (
                        <SavedViewsSection
                            savedViews={state.savedViews}
                            onApplyView={handleApplyView}
                            onDeleteView={handleDeleteView}
                        />
                    )}
                </div>

                <div className="lg:col-span-2">
                    <ResultsSection
                        listRef={React.useRef<HTMLDivElement>(null)}
                        loading={isLoading}
                        error={isError ? String(error) : null}
                        products={products}
                        total={total}
                        columns={state.columns}
                        keyToName={keyToName}
                        keyToType={keyToType}
                        offset={state.offset}
                        limit={state.limit}
                        sort={state.sort}
                        onRemoveColumn={(key) => dispatch({type: 'REMOVE_COLUMN', payload: key})}
                        onChangeSort={(sort) => dispatch({type: 'SET_SORT', payload: sort})}
                        onPrevPage={actions.prevPage}
                        onNextPage={actions.nextPage}
                    />
                </div>
            </div>

            <SaveViewDialog
                open={state.saveDialogOpen}
                viewName={state.viewName}
                rulesCount={state.rules.length}
                searchSku={state.searchSku}
                columnsCount={state.columns.length}
                onOpenChange={(open) => dispatch({type: open ? 'OPEN_SAVE_DIALOG' : 'CLOSE_SAVE_DIALOG'})}
                onViewNameChange={(name) => dispatch({type: 'SET_VIEW_NAME', payload: name})}
                onSave={handleSaveWithNotification}
                onCancel={actions.closeSaveDialog}
            />
        </div>
    );
};

/**
 * Main Component with Provider
 */
const Home: React.FC = () => {
    return (
        <FilterStateProvider>
            <AppContent/>
        </FilterStateProvider>
    );
};

export default Home;