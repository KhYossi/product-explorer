'use client';

/**
 * Filter State Management Provider
 * 
 * Centralized state management for the product filtering system using
 * React Context and useReducer. This provides a single source of truth
 * for all filter-related state and actions.
 * 
 * Benefits:
 * - Eliminates prop drilling
 * - Centralizes state logic
 * - Makes data flow more predictable
 * - Easier to test and debug
 */

import React, { createContext, useContext, useReducer, useEffect, useMemo } from 'react';
import type { InternalQuerySort } from '../types/query-engine/common';
import type { FilterRule } from '../types/ui';
import type { SavedView } from '../utils/api';
import { DEFAULT_COLUMNS, PAGINATION } from '../constants/app';
import { getSavedViews } from '../utils/api';

// State Types
export interface FilterState {
  // Filter Configuration
  columns: string[];
  rules: FilterRule[];
  searchSku: string;
  sort?: InternalQuerySort;
  
  // Pagination
  offset: number;
  limit: number;
  
  // UI State
  saveDialogOpen: boolean;
  viewName: string;
  savedViews: SavedView[];
  
  // Loading States
  isInitialized: boolean;
}

// Action Types
export type FilterAction =
  | { type: 'SET_COLUMNS'; payload: string[] }
  | { type: 'ADD_COLUMN'; payload: string }
  | { type: 'REMOVE_COLUMN'; payload: string }
  | { type: 'TOGGLE_COLUMN'; payload: string }
  | { type: 'SET_RULES'; payload: FilterRule[] }
  | { type: 'ADD_RULE'; payload?: FilterRule }
  | { type: 'UPDATE_RULE'; payload: { index: number; updates: Partial<FilterRule> } }
  | { type: 'REMOVE_RULE'; payload: number }
  | { type: 'SET_SEARCH_SKU'; payload: string }
  | { type: 'SET_SORT'; payload: InternalQuerySort | undefined }
  | { type: 'SET_OFFSET'; payload: number }
  | { type: 'SET_LIMIT'; payload: number }
  | { type: 'GO_TO_PAGE'; payload: number }
  | { type: 'RESET_PAGINATION' }
  | { type: 'NEXT_PAGE' }
  | { type: 'PREV_PAGE' }
  | { type: 'OPEN_SAVE_DIALOG' }
  | { type: 'CLOSE_SAVE_DIALOG' }
  | { type: 'SET_VIEW_NAME'; payload: string }
  | { type: 'SET_SAVED_VIEWS'; payload: SavedView[] }
  | { type: 'RESET_FILTERS' }
  | { type: 'APPLY_VIEW'; payload: SavedView }
  | { type: 'INITIALIZE_FROM_URL'; payload: Partial<FilterState> }
  | { type: 'SET_INITIALIZED'; payload: boolean };

// Initial State
const initialState: FilterState = {
  columns: [...DEFAULT_COLUMNS],
  rules: [],
  searchSku: '',
  sort: undefined,
  offset: 0,
  limit: PAGINATION.DEFAULT_LIMIT,
  saveDialogOpen: false,
  viewName: '',
  savedViews: [],
  isInitialized: false,
};

// Reducer Function
function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case 'SET_COLUMNS':
      return { ...state, columns: action.payload };
      
    case 'ADD_COLUMN':
      if (state.columns.includes(action.payload) || state.columns.length >= 30) {
        return state;
      }
      return { ...state, columns: [...state.columns, action.payload] };
      
    case 'REMOVE_COLUMN':
      return { 
        ...state, 
        columns: state.columns.filter(col => col !== action.payload) 
      };
      
    case 'TOGGLE_COLUMN':
      const columnExists = state.columns.includes(action.payload);
      if (columnExists) {
        return { 
          ...state, 
          columns: state.columns.filter(col => col !== action.payload) 
        };
      } else if (state.columns.length < 30) {
        return { 
          ...state, 
          columns: [...state.columns, action.payload] 
        };
      }
      return state;
      
    case 'SET_RULES':
      return { ...state, rules: action.payload, offset: 0 };
      
    case 'ADD_RULE':
      if (state.rules.length >= 30) return state;
      const newRule = action.payload || { key: '', operator: '$eq' as const, value: '' };
      return { ...state, rules: [...state.rules, newRule], offset: 0 };
      
    case 'UPDATE_RULE':
      return {
        ...state,
        rules: state.rules.map((rule, idx) => 
          idx === action.payload.index 
            ? { ...rule, ...action.payload.updates }
            : rule
        ),
        offset: 0
      };
      
    case 'REMOVE_RULE':
      return { 
        ...state, 
        rules: state.rules.filter((_, idx) => idx !== action.payload),
        offset: 0
      };
      
    case 'SET_SEARCH_SKU':
      return { ...state, searchSku: action.payload, offset: 0 };
      
    case 'SET_SORT':
      return { ...state, sort: action.payload };
      
    case 'SET_OFFSET':
      return { ...state, offset: action.payload };
      
    case 'SET_LIMIT':
      return { ...state, limit: action.payload, offset: 0 };
      
    case 'GO_TO_PAGE':
      const targetPage = Math.max(1, action.payload);
      const newOffset = (targetPage - 1) * state.limit;
      return { ...state, offset: newOffset };
      
    case 'RESET_PAGINATION':
      return { ...state, offset: 0 };
      
    case 'NEXT_PAGE':
      return { ...state, offset: state.offset + state.limit };
      
    case 'PREV_PAGE':
      return { ...state, offset: Math.max(0, state.offset - state.limit) };
      
    case 'OPEN_SAVE_DIALOG':
      return { ...state, saveDialogOpen: true, viewName: '' };
      
    case 'CLOSE_SAVE_DIALOG':
      return { ...state, saveDialogOpen: false, viewName: '' };
      
    case 'SET_VIEW_NAME':
      return { ...state, viewName: action.payload };
      
    case 'SET_SAVED_VIEWS':
      return { ...state, savedViews: action.payload };
      
    case 'RESET_FILTERS':
      return { 
        ...state, 
        rules: [], 
        searchSku: '', 
        offset: 0,
        sort: undefined
      };
      
    case 'APPLY_VIEW':
      // Extract rules and searchSku from the filter property
      const filter = action.payload.filter;
      const extractedRules: FilterRule[] = [];
      let extractedSearchSku = '';
      
      if (filter) {
        // Extract SKU search
        const skuFilter = filter.skuId;
        if (skuFilter && typeof skuFilter === "object" && "$regex" in skuFilter) {
          extractedSearchSku = skuFilter.$regex as string;
        }
        
        // Extract attribute rules
        const attributesFilter = filter.attributes as Record<string, Record<string, unknown>> | undefined;
        if (attributesFilter) {
          for (const [key, filterValue] of Object.entries(attributesFilter)) {
            const operators = Object.keys(filterValue);
            if (operators.length > 0) {
              const operator = operators[0] as FilterRule["operator"];
              const rawValue = filterValue[operator];
              
              let value: string = "";
              if (operator === "$in" && Array.isArray(rawValue)) {
                value = rawValue.map(item => String(item)).join(",");
              } else {
                value = String(rawValue);
              }
              
              extractedRules.push({ key, operator, value });
            }
          }
        }
      }
      
      return {
        ...state,
        rules: extractedRules,
        columns: action.payload.columns || [...DEFAULT_COLUMNS],
        searchSku: extractedSearchSku,
        offset: 0,
        sort: undefined
      };
      
    case 'INITIALIZE_FROM_URL':
      return { ...state, ...action.payload };
      
    case 'SET_INITIALIZED':
      return { ...state, isInitialized: action.payload };
      
    default:
      return state;
  }
}

// Context Types
interface FilterContextType {
  state: FilterState;
  dispatch: React.Dispatch<FilterAction>;
  
  // Computed Values
  hasActiveFilters: boolean;
  hasCustomColumns: boolean;
  canAddColumn: boolean;
  canAddRule: boolean;
  
  // Convenience Actions (optional - can use dispatch directly)
  actions: {
    // Column management
    toggleColumn: (key: string) => void;
    addColumn: (key: string) => void;
    removeColumn: (key: string) => void;
    setColumns: (columns: string[]) => void;
    
    // Rule management
    addRule: () => void;
    updateRule: (index: number, updates: Partial<FilterRule>) => void;
    removeRule: (index: number) => void;
    setRules: (rules: FilterRule[]) => void;
    
    // Search and sort
    setSearchSku: (sku: string) => void;
    setSort: (sort?: InternalQuerySort) => void;
    
    // Pagination
    nextPage: () => void;
    prevPage: () => void;
    setLimit: (limit: number) => void;
    goToPage: (page: number) => void;
    setOffset: (offset: number) => void;
    resetPagination: () => void;
    
    // Dialog management
    openSaveDialog: () => void;
    closeSaveDialog: () => void;
    setViewName: (name: string) => void;
    
    // Filters and views
    resetFilters: () => void;
    applyView: (view: SavedView) => void;
  };
}

// Context Creation
const FilterContext = createContext<FilterContextType | null>(null);

// Provider Props
interface FilterStateProviderProps {
  children: React.ReactNode;
}

// Provider Component
export const FilterStateProvider: React.FC<FilterStateProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(filterReducer, initialState);
  
  // Initialize saved views on mount
  useEffect(() => {
    const views = getSavedViews();
    dispatch({ type: 'SET_SAVED_VIEWS', payload: views });
  }, []);
  
  // Computed values
  const computed = useMemo(() => {
    const hasActiveFilters = state.rules.length > 0 || state.searchSku.length > 0 || state.sort !== undefined;
    const hasCustomColumns = state.columns.length !== DEFAULT_COLUMNS.length || 
      !DEFAULT_COLUMNS.every(col => state.columns.includes(col));
    const canAddColumn = state.columns.length < 30;
    const canAddRule = state.rules.length < 30;
    
    return { hasActiveFilters, hasCustomColumns, canAddColumn, canAddRule };
  }, [state.rules, state.searchSku, state.sort, state.columns]);
  
  // Convenience actions
  const actions = useMemo(() => ({
    // Column management
    toggleColumn: (key: string) => dispatch({ type: 'TOGGLE_COLUMN', payload: key }),
    addColumn: (key: string) => dispatch({ type: 'ADD_COLUMN', payload: key }),
    removeColumn: (key: string) => dispatch({ type: 'REMOVE_COLUMN', payload: key }),
    setColumns: (columns: string[]) => dispatch({ type: 'SET_COLUMNS', payload: columns }),
    
    // Rule management
    addRule: () => dispatch({ type: 'ADD_RULE' }),
    updateRule: (index: number, updates: Partial<FilterRule>) => 
      dispatch({ type: 'UPDATE_RULE', payload: { index, updates } }),
    removeRule: (index: number) => dispatch({ type: 'REMOVE_RULE', payload: index }),
    setRules: (rules: FilterRule[]) => dispatch({ type: 'SET_RULES', payload: rules }),
    
    // Search and sort
    setSearchSku: (sku: string) => dispatch({ type: 'SET_SEARCH_SKU', payload: sku }),
    setSort: (sort?: InternalQuerySort) => dispatch({ type: 'SET_SORT', payload: sort }),
    
    // Pagination
    nextPage: () => dispatch({ type: 'NEXT_PAGE' }),
    prevPage: () => dispatch({ type: 'PREV_PAGE' }),
    setLimit: (limit: number) => dispatch({ type: 'SET_LIMIT', payload: limit }),
    goToPage: (page: number) => dispatch({ type: 'GO_TO_PAGE', payload: page }),
    setOffset: (offset: number) => dispatch({ type: 'SET_OFFSET', payload: offset }),
    resetPagination: () => dispatch({ type: 'RESET_PAGINATION' }),
    
    // Dialog management
    openSaveDialog: () => dispatch({ type: 'OPEN_SAVE_DIALOG' }),
    closeSaveDialog: () => dispatch({ type: 'CLOSE_SAVE_DIALOG' }),
    setViewName: (name: string) => dispatch({ type: 'SET_VIEW_NAME', payload: name }),
    
    // Filters and views
    resetFilters: () => dispatch({ type: 'RESET_FILTERS' }),
    applyView: (view: SavedView) => dispatch({ type: 'APPLY_VIEW', payload: view }),
  }), []);
  
  const contextValue: FilterContextType = {
    state,
    dispatch,
    ...computed,
    actions,
  };
  
  return (
    <FilterContext.Provider value={contextValue}>
      {children}
    </FilterContext.Provider>
  );
};

// Custom Hook
export const useFilterState = (): FilterContextType => {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error('useFilterState must be used within a FilterStateProvider');
  }
  return context;
};

