'use client';

/**
 * Attribute State Management Provider
 *
 * Manages attribute metadata with caching, search functionality, and consistent
 * state management pattern matching the FilterState approach.
 *
 * Provides:
 * - Attribute metadata cache with automatic fetching
 * - Search functionality with pagination and caching
 * - Loading states for better UX
 * - Consistent reducer-based state management
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useMemo,
  useCallback,
  useRef,
  useEffect,
} from 'react';

import { SupplierAttribute } from '../types/attribute';
import type { SupplierAttributeQuery } from '../types/query-engine/attribute';
import { fetchAttributes } from '../utils/api';

// State Definition
interface AttributeState {
  /** Cached attributes by key for quick lookup */
  byKey: Record<string, SupplierAttribute>;
  /** Keys currently being loaded to prevent duplicate requests */
  loadingKeys: Set<string>;
  /** Search results cache */
  searchCache: Record<string, AttributeSearchResult>;
  /** Active search promises to prevent duplicate requests */
  searchPromises: Record<string, Promise<AttributeSearchResult>>;
}

// Action Types
export type AttributeAction =
  | { type: 'UPSERT_ATTRIBUTES'; payload: SupplierAttribute[] }
  | { type: 'SET_LOADING'; payload: { keys: string[]; loading: boolean } }
  | { type: 'CACHE_SEARCH_RESULT'; payload: { key: string; result: AttributeSearchResult } }
  | {
      type: 'SET_SEARCH_PROMISE';
      payload: { key: string; promise?: Promise<AttributeSearchResult> };
    };

// Search Result Type
export type AttributeSearchResult = {
  items: SupplierAttribute[];
  total: number;
};

// Initial State
const initialState: AttributeState = {
  byKey: {},
  loadingKeys: new Set(),
  searchCache: {},
  searchPromises: {},
};

// Reducer Function
function attributeReducer(state: AttributeState, action: AttributeAction): AttributeState {
  switch (action.type) {
    case 'UPSERT_ATTRIBUTES': {
      const newByKey = { ...state.byKey };
      let hasChanges = false;

      for (const attr of action.payload) {
        const existing = newByKey[attr.key];
        if (!existing || existing.updatedAt !== attr.updatedAt) {
          newByKey[attr.key] = attr;
          hasChanges = true;
        }
      }

      return hasChanges ? { ...state, byKey: newByKey } : state;
    }

    case 'SET_LOADING': {
      const newLoadingKeys = new Set(state.loadingKeys);

      for (const key of action.payload.keys) {
        if (action.payload.loading) {
          newLoadingKeys.add(key);
        } else {
          newLoadingKeys.delete(key);
        }
      }

      return { ...state, loadingKeys: newLoadingKeys };
    }

    case 'CACHE_SEARCH_RESULT': {
      return {
        ...state,
        searchCache: {
          ...state.searchCache,
          [action.payload.key]: action.payload.result,
        },
      };
    }

    case 'SET_SEARCH_PROMISE': {
      const newPromises = { ...state.searchPromises };

      if (action.payload.promise) {
        newPromises[action.payload.key] = action.payload.promise;
      } else {
        delete newPromises[action.payload.key];
      }

      return { ...state, searchPromises: newPromises };
    }

    default:
      return state;
  }
}

// Context Types
interface AttributeContextType {
  state: AttributeState;
  dispatch: React.Dispatch<AttributeAction>;

  // Computed Values
  attributeCount: number;
  isLoading: boolean;

  // Convenience Methods
  actions: {
    upsertAttributes: (attributes: SupplierAttribute[]) => void;
    ensureAttributeKeys: (keys: string[]) => Promise<void>;
    searchAttributes: (
      query: string,
      limit?: number,
      offset?: number
    ) => Promise<AttributeSearchResult>;
  };

  // Selectors
  getAttributeByKey: (key: string) => SupplierAttribute | undefined;
  getAttributeMap: () => Record<string, SupplierAttribute>;
}

// Context Creation
const AttributeContext = createContext<AttributeContextType | null>(null);

// Provider Props
interface AttributeStateProviderProps {
  children: React.ReactNode;
}

// Provider Component
export const AttributeStateProvider: React.FC<AttributeStateProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(attributeReducer, initialState);

  // Use ref to access current state in callbacks without dependencies
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Computed values
  const computed = useMemo(() => {
    const attributeCount = Object.keys(state.byKey).length;
    const isLoading = state.loadingKeys.size > 0;

    return { attributeCount, isLoading };
  }, [state.byKey, state.loadingKeys]);

  // Convenience methods using useCallback for stable references
  const upsertAttributes = useCallback((attributes: SupplierAttribute[]) => {
    dispatch({ type: 'UPSERT_ATTRIBUTES', payload: attributes });
  }, []);

  const ensureAttributeKeys = useCallback(async (keys: string[]): Promise<void> => {
    const currentState = stateRef.current;
    const missing = keys.filter(
      k => k && !currentState.byKey[k] && !currentState.loadingKeys.has(k)
    );
    if (missing.length === 0) {
      return;
    }

    // Mark keys as loading
    dispatch({ type: 'SET_LOADING', payload: { keys: missing, loading: true } });

    try {
      const query: SupplierAttributeQuery = {
        filter: { key: { $in: missing } },
        pagination: { offset: 0, limit: Math.max(30, missing.length) },
      };
      const res = await fetchAttributes(query);
      dispatch({ type: 'UPSERT_ATTRIBUTES', payload: res.data });
    } finally {
      // Clear loading state
      dispatch({ type: 'SET_LOADING', payload: { keys: missing, loading: false } });
    }
  }, []); // Remove state dependencies to prevent infinite loops

  const searchAttributes = useCallback(
    async (q: string, limit = 30, offset = 0): Promise<AttributeSearchResult> => {
      const trimmed = q.trim();
      const key = `${trimmed}|${offset}|${limit}`;
      const currentState = stateRef.current;

      // Return cached result if available
      if (currentState.searchCache[key]) {
        return currentState.searchCache[key];
      }

      // Return existing promise if request is in flight
      if (key in currentState.searchPromises) {
        return currentState.searchPromises[key];
      }

      // Create and cache the promise
      const promise = (async () => {
        try {
          let result: AttributeSearchResult;

          if (!trimmed) {
            const res = await fetchAttributes({
              pagination: { offset, limit },
              sort: { field: 'name', order: 'ASC' },
            });
            dispatch({ type: 'UPSERT_ATTRIBUTES', payload: res.data });
            result = { items: res.data, total: res.total };
          } else {
            // Perform API-backed search on both name and key
            const [byName, byKey] = await Promise.all([
              fetchAttributes({
                filter: { name: { $regex: trimmed } },
                pagination: { offset, limit },
                sort: { field: 'name', order: 'ASC' },
              }),
              fetchAttributes({
                filter: { key: { $regex: trimmed } },
                pagination: { offset, limit },
                sort: { field: 'name', order: 'ASC' },
              }),
            ]);

            const map: Record<string, SupplierAttribute> = {};
            for (const a of byName.data) {
              map[a.key] = a;
            }
            for (const a of byKey.data) {
              map[a.key] = a;
            }

            const items = Object.values(map).slice(0, limit);
            dispatch({ type: 'UPSERT_ATTRIBUTES', payload: items });

            // Best-effort total: union could exceed either total; show the max as a hint
            const total = Math.max(byName.total, byKey.total);
            result = { items, total };
          }

          // Cache the result
          dispatch({ type: 'CACHE_SEARCH_RESULT', payload: { key, result } });
          return result;
        } finally {
          // Clean up promise cache
          dispatch({ type: 'SET_SEARCH_PROMISE', payload: { key } });
        }
      })();

      // Cache the promise
      dispatch({ type: 'SET_SEARCH_PROMISE', payload: { key, promise } });
      return promise;
    },
    []
  ); // Remove state dependencies to prevent infinite loops

  const actions = useMemo(
    () => ({
      upsertAttributes,
      ensureAttributeKeys,
      searchAttributes,
    }),
    [upsertAttributes, ensureAttributeKeys, searchAttributes]
  );

  // Selectors
  const getAttributeByKey = useMemo(() => {
    return (key: string) => state.byKey[key];
  }, [state.byKey]);

  const getAttributeMap = useMemo(() => {
    return () => state.byKey;
  }, [state.byKey]);

  const contextValue: AttributeContextType = {
    state,
    dispatch,
    ...computed,
    actions,
    getAttributeByKey,
    getAttributeMap,
  };

  return <AttributeContext.Provider value={contextValue}>{children}</AttributeContext.Provider>;
};

// Custom Hook
export const useAttributeState = (): AttributeContextType => {
  const context = useContext(AttributeContext);
  if (!context) {
    throw new Error('useAttributeState must be used within an AttributeStateProvider');
  }
  return context;
};

// Compatibility hook to maintain backward compatibility
export const useAttributeMap = () => {
  const { getAttributeMap } = useAttributeState();
  return getAttributeMap();
};

// Additional utility hooks
export const useAttributeByKey = (key: string) => {
  const { getAttributeByKey } = useAttributeState();
  return useMemo(() => getAttributeByKey(key), [getAttributeByKey, key]);
};

export const useAttributeSearch = () => {
  const { actions } = useAttributeState();
  return actions.searchAttributes;
};

export const useEnsureAttributeKeys = () => {
  const { actions } = useAttributeState();
  return actions.ensureAttributeKeys;
};
