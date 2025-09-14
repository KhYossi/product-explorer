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
import {useColumnDisplay} from "./hooks/useAttributeDisplay";
import {DEBOUNCE_DELAYS} from "./constants/app";
import type {Product} from "./types/product";

// State Management Imports
import {useFilterState} from "./providers/FilterStateProvider";
import {useFilterSync} from "./hooks/useFilterSync";

// UI Components - Lazy loaded for better performance
import {ThemeToggle} from "./components/ThemeToggle";
const ControlsSection = React.lazy(() => import("@/app/components/sections/ControlsSection"));
const ResultsSection = React.lazy(() => import("@/app/components/sections/ResultsSection"));
const SavedViewsSection = React.lazy(() => import("@/app/components/sections/SavedViewsSection"));
const SaveViewDialog = React.lazy(() => import("@/app/components/dialogs/SaveViewDialog"));

/**
 * Main App Logic Component (inside provider)
 */
const AppContent: React.FC = () => {
    // State Management - Much cleaner!
    const {state, dispatch, actions} = useFilterState();
    const {handleSaveView, handleApplyView, handleDeleteView, handleApplyPreset} = useFilterSync();

    // External hooks
    const {keyToName, keyToType} = useColumnDisplay(state.columns);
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

    // Enhanced delete handler with notifications
    const handleDeleteWithNotification = (viewName: string) => {
        try {
            handleDeleteView(viewName);
            notifySuccess('View deleted successfully', {
                description: `"${viewName}" has been removed from your saved views.`,
            });
        } catch {
            notifyError(new Error('Failed to delete view'), {
                description: 'Could not delete the view. Please try again.',
                action: {
                    label: 'Retry',
                    onClick: () => handleDeleteWithNotification(viewName),
                }
            });
        }
    };

    return (
        <div className="container mx-auto p-6 space-y-6 max-w-none">
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Trustana Product Explorer</h1>
                    <p className="text-muted-foreground">Filter and explore product data with advanced query
                        capabilities</p>
                </div>
                <ThemeToggle/>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                <div className="lg:col-span-1 space-y-6">
                    <React.Suspense fallback={<div className="p-4 text-center text-muted-foreground">Loading controls...</div>}>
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
                    </React.Suspense>

                    {state.savedViews.length > 0 && (
                        <React.Suspense fallback={<div className="p-4 text-center text-muted-foreground">Loading saved views...</div>}>
                            <SavedViewsSection
                            savedViews={state.savedViews}
                            onApplyView={handleApplyView}
                            onDeleteView={handleDeleteWithNotification}
                            />
                        </React.Suspense>
                    )}
                </div>

                <div className="lg:col-span-2 2xl:col-span-3">
                    <React.Suspense fallback={<div className="border rounded-lg p-12 text-center text-muted-foreground">Loading results...</div>}>
                        <ResultsSection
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
                        onSetLimit={actions.setLimit}
                        onGoToPage={actions.goToPage}
                        />
                    </React.Suspense>
                </div>
            </div>

            <React.Suspense fallback={null}>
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
            </React.Suspense>
        </div>
    );
};

/**
 * Main Component
 */
const Home: React.FC = () => {
    return <AppContent/>;
};

export default Home;