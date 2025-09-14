/**
 * Filter Synchronization Hook
 *
 * Manages URL synchronization and saved views operations for the filter state.
 * This hook handles the complex logic of keeping URL state in sync with the
 * filter state and managing saved view operations.
 */

import { useCallback, useEffect } from 'react';

import { DEFAULT_COLUMNS } from '../constants/app';
import { AttributeFieldType } from '../enums/attribute';
import { useAttributeState } from '../providers/AttributeStateProvider';
import { useFilterState } from '../providers/FilterStateProvider';
import type { FilterRule } from '../types/ui';
import {
  decodeFilterFromUrl,
  encodeFilterToUrl,
  saveView,
  deleteView,
  getSavedViews,
} from '../utils/api';
import type { SavedView } from '../utils/api';
import { buildProductQuery, parseFilterToRules, extractSkuSearch } from '../utils/queryBuilder';

export const useFilterSync = () => {
  const { state, dispatch } = useFilterState();
  const { getAttributeMap, actions } = useAttributeState();
  const attributeMap = getAttributeMap();

  // Initialize from URL on mount
  useEffect(() => {
    const initializeFromUrl = async () => {
      const params = new URLSearchParams(window.location.search);
      const urlState = decodeFilterFromUrl(params);

      if (urlState.columnMetadata) {
        // Inject column metadata into attribute store
        const attributes = Object.entries(urlState.columnMetadata).map(([key, meta]) => ({
          id: key,
          key,
          name: meta.name,
          type: meta.type as AttributeFieldType,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }));
        actions.upsertAttributes(attributes);
      } else if (urlState.columns) {
        // If no metadata saved, try to fetch attribute data for columns
        try {
          await actions.ensureAttributeKeys(urlState.columns);
        } catch (error) {
          console.warn('Failed to load attribute metadata from URL columns:', error);
        }
      }

      if (urlState.filter || urlState.columns || urlState.sort) {
        const initializationData: Partial<{
          rules: FilterRule[];
          searchSku: string;
          columns: string[];
          sort: typeof urlState.sort;
        }> = {};

        if (urlState.filter) {
          const rules = parseFilterToRules(urlState.filter);
          const searchSku = extractSkuSearch(urlState.filter);
          initializationData.rules = rules;
          initializationData.searchSku = searchSku;
        }

        if (urlState.columns) {
          initializationData.columns = urlState.columns;
        }

        if (urlState.sort) {
          initializationData.sort = urlState.sort;
        }

        dispatch({ type: 'INITIALIZE_FROM_URL', payload: initializationData });
      }

      dispatch({ type: 'SET_INITIALIZED', payload: true });
    };

    initializeFromUrl();
  }, [dispatch, actions]);

  // Update URL when state changes (excluding pagination to avoid loops)
  useEffect(() => {
    if (!state.isInitialized) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const query = buildProductQuery(state.rules, state.searchSku, 0, state.limit, state.sort);

    const attributeMetadata = Object.fromEntries(
      Object.entries(attributeMap).map(([key, attr]) => [key, { name: attr.name, type: attr.type }])
    );

    encodeFilterToUrl(query.filter || {}, state.columns, params, state.sort, attributeMetadata);

    // Clear URL if back to default state
    const hasFilters = query.filter && (Object.keys(query.filter).length > 0 || state.searchSku);
    const hasCustomColumns =
      state.columns.length !== DEFAULT_COLUMNS.length ||
      !DEFAULT_COLUMNS.every(col => state.columns.includes(col));
    const hasSort = state.sort !== undefined;

    if (!hasFilters && !hasCustomColumns && !hasSort) {
      window.history.replaceState({}, '', window.location.pathname);
    } else {
      const url = `${window.location.pathname}?${params.toString()}`;
      window.history.replaceState({}, '', url);
    }
  }, [
    state.rules,
    state.columns,
    state.searchSku,
    state.sort,
    state.limit,
    attributeMap,
    state.isInitialized,
  ]);

  // Ensure attribute metadata for columns and rules
  useEffect(() => {
    const keys = Array.from(
      new Set([...state.columns, ...state.rules.map(r => r.key).filter(Boolean)])
    );

    if (keys.length > 0) {
      actions.ensureAttributeKeys(keys).catch(console.error);
    }
  }, [state.columns, state.rules, actions]);

  // Saved view operations
  const handleSaveView = useCallback(async () => {
    if (!state.viewName.trim()) {
      return false;
    }

    try {
      const query = buildProductQuery(state.rules, state.searchSku, 0, state.limit);

      // Gather column metadata
      const columnMetadata: Record<string, { name: string; type: string }> = {};
      state.columns.forEach(col => {
        if (attributeMap[col]) {
          columnMetadata[col] = {
            name: attributeMap[col].name,
            type: attributeMap[col].type,
          };
        }
      });

      const newView: SavedView = {
        name: state.viewName.trim(),
        filter: query.filter || {},
        columns: state.columns,
        ...(Object.keys(columnMetadata).length > 0 && { columnMetadata }),
      };

      await saveView(newView);

      // Update saved views and close dialog
      const updatedViews = getSavedViews();
      dispatch({ type: 'SET_SAVED_VIEWS', payload: updatedViews });
      dispatch({ type: 'CLOSE_SAVE_DIALOG' });

      return true;
    } catch (error) {
      console.error('Failed to save view:', error);
      return false;
    }
  }, [
    state.viewName,
    state.rules,
    state.searchSku,
    state.limit,
    state.columns,
    attributeMap,
    dispatch,
  ]);

  const handleApplyView = useCallback(
    async (view: SavedView) => {
      // Apply the view to state
      dispatch({ type: 'APPLY_VIEW', payload: view });

      // Use saved column metadata if available
      if (view.columnMetadata) {
        const attributes = Object.entries(view.columnMetadata).map(([key, meta]) => ({
          id: key,
          key,
          name: meta.name,
          type: meta.type as AttributeFieldType,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }));
        actions.upsertAttributes(attributes);
      } else {
        // Fall back to API request for columns without saved metadata
        try {
          await actions.ensureAttributeKeys(view.columns || []);
        } catch (error) {
          console.warn('Failed to load attribute metadata for saved view columns:', error);
        }
      }
    },
    [dispatch, actions]
  );

  const handleDeleteView = useCallback(
    (name: string) => {
      deleteView(name);
      const updatedViews = getSavedViews();
      dispatch({ type: 'SET_SAVED_VIEWS', payload: updatedViews });
    },
    [dispatch]
  );

  const handleApplyPreset = useCallback(
    async (preset: {
      rules: FilterRule[];
      searchSku?: string;
      columns?: string[];
      columnMetadata?: Record<string, { name: string; type: string }>;
    }) => {
      // Set the preset data
      dispatch({ type: 'SET_RULES', payload: preset.rules });
      dispatch({ type: 'SET_SEARCH_SKU', payload: preset.searchSku || '' });
      dispatch({ type: 'SET_COLUMNS', payload: preset.columns || [...DEFAULT_COLUMNS] });
      dispatch({ type: 'RESET_PAGINATION' });

      // Handle metadata
      if (preset.columnMetadata) {
        const attributes = Object.entries(preset.columnMetadata).map(([key, meta]) => ({
          id: key,
          key,
          name: meta.name,
          type: meta.type as AttributeFieldType,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }));
        actions.upsertAttributes(attributes);
      } else if (preset.columns) {
        try {
          await actions.ensureAttributeKeys(preset.columns);
        } catch (error) {
          console.warn('Failed to load attribute metadata for preset columns:', error);
        }
      }
    },
    [dispatch, actions]
  );

  return {
    // State
    isInitialized: state.isInitialized,

    // Operations
    handleSaveView,
    handleApplyView,
    handleDeleteView,
    handleApplyPreset,
  };
};
