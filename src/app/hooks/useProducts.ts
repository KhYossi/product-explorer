/**
 * Product Data Fetching Hook
 * 
 * A React Query-based hook for fetching product data with comprehensive
 * error handling, retry logic, and performance monitoring.
 * 
 * @example
 * ```tsx
 * const { data, isLoading, error } = useProducts({
 *   query: {
 *     filter: {
 *       attributes: {
 *         price: { $gte: 100 }
 *       }
 *     },
 *     pagination: { offset: 0, limit: 100 }
 *   },
 *   onError: (error) => console.error('Failed to load products:', error)
 * });
 * ```
 */

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchProducts } from "../utils/api";
import type { ProductQuery } from "../types/query-engine/product";

/**
 * Configuration options for the useProducts hook
 */
interface UseProductsOptions {
  /** The product query to execute */
  query: ProductQuery;
  
  /** Whether the query should be enabled (default: true) */
  enabled?: boolean;
  
  /** Whether to retry failed requests (default: true) */
  retryOnError?: boolean;
  
  /** Custom error handler called when queries fail */
  onError?: (error: Error) => void;
}

const logError = async (error: Error, context: Record<string, unknown>) => {
  try {
    await fetch('/api/errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventId: `query_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        message: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
        source: 'useProducts',
        context,
        url: typeof window !== 'undefined' ? window.location.href : 'unknown',
        severity: getErrorSeverity(error),
      }),
    });
  } catch (logError) {
    console.warn('Failed to log error:', logError);
  }
};

const getErrorSeverity = (error: Error): 'low' | 'medium' | 'high' | 'critical' => {
  const message = error.message.toLowerCase();
  
  if (message.includes('network') || message.includes('fetch failed')) {
    return 'medium';
  }
  if (message.includes('timeout') || message.includes('aborted')) {
    return 'medium';
  }
  if (message.includes('500') || message.includes('server')) {
    return 'high';
  }
  if (message.includes('400') || message.includes('bad request')) {
    return 'low';
  }
  
  return 'medium';
};

const shouldRetry = (failureCount: number, error: Error): boolean => {
  // Don't retry client errors (4xx)
  if (error.message.includes('400') || error.message.includes('404')) {
    return false;
  }
  
  // Retry network/server errors up to 3 times
  if (failureCount < 3) {
    if (error.message.includes('network') || 
        error.message.includes('500') || 
        error.message.includes('fetch failed')) {
      return true;
    }
  }
  
  return false;
};

const getRetryDelay = (attemptIndex: number): number => {
  // Exponential backoff: 1s, 2s, 4s
  return Math.min(1000 * Math.pow(2, attemptIndex), 5000);
};

export const useProducts = ({ 
  query, 
  enabled = true, 
  retryOnError = true,
  onError 
}: UseProductsOptions) => {
  // Stabilize query key to prevent unnecessary refetches
  const stableQueryKey = useMemo(() => ["products", JSON.stringify(query)], [query]);
  
  return useQuery({
    queryKey: stableQueryKey,
    queryFn: async () => {
      try {
        const startTime = performance.now();
        const result = await fetchProducts(query);
        const endTime = performance.now();
        
        // Log successful queries in development for performance monitoring
        if (process.env.NODE_ENV === 'development') {
          console.log(`Products query completed in ${Math.round(endTime - startTime)}ms`, {
            filters: Object.keys(query.filter || {}).length,
            results: result.data?.length || 0,
          });
        }
        
        return result;
      } catch (error) {
        const queryError = error instanceof Error ? error : new Error(String(error));
        
        // Log the error
        await logError(queryError, { query, timestamp: new Date().toISOString() });
        
        // Call custom error handler if provided
        if (onError) {
          onError(queryError);
        }
        
        throw queryError;
      }
    },
    enabled,
    retry: retryOnError ? shouldRetry : false,
    retryDelay: getRetryDelay,
    staleTime: 2 * 60 * 1000, // 2 minutes for product data
    gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
    
    // Network mode configuration
    networkMode: 'online',
    
    // Refetch configuration
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: true,
  });
};