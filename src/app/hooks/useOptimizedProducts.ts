import { useMemo } from 'react';

import type { Product } from '../types/product';

// Optimized product data structure for better performance
export interface OptimizedProduct {
  id: string;
  skuId: string;
  createdAt: number;
  updatedAt: number;
  createdAtFormatted: string;
  updatedAtFormatted: string;
  attributeMap: Record<string, unknown>;
}

/**
 * Hook to optimize product data structure for table rendering
 * Pre-computes expensive operations to improve render performance
 */
export const useOptimizedProducts = (products: Product[]): OptimizedProduct[] => {
  return useMemo(() => {
    return products.map(product => {
      // Pre-compute attribute lookup map for O(1) access
      const attributeMap: Record<string, unknown> = {};
      for (const attr of product.attributes) {
        attributeMap[attr.key] = attr.value;
      }

      // Pre-format dates to avoid repeated Date parsing
      const createdDate = new Date(product.createdAt);
      const updatedDate = new Date(product.updatedAt);

      return {
        id: product.id,
        skuId: product.skuId,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
        createdAtFormatted: createdDate.toLocaleDateString(),
        updatedAtFormatted: updatedDate.toLocaleDateString(),
        attributeMap,
      };
    });
  }, [products]);
};
