'use client';

import { Loader2 } from 'lucide-react';

import { AttributeFieldType } from '../enums/attribute';
import { useOptimizedProducts } from '../hooks';
import type { Product } from '../types/product';
import type { InternalQuerySort } from '../types/query-engine/common';

import { RichTextStyles, VirtualTable } from './table';

interface Props {
  error: string | null;
  loading: boolean;
  products: Product[];
  columns: string[];
  keyToName: Record<string, string>;
  keyToType: Record<string, AttributeFieldType>;
  offset: number;
  onRemoveColumn: (key: string) => void;
  sort?: InternalQuerySort;
  onChangeSort: (sort?: InternalQuerySort) => void;
}

export default function ProductTable({
  error,
  loading,
  products,
  columns,
  keyToName,
  keyToType,
  offset,
  onRemoveColumn,
  sort,
  onChangeSort,
}: Props) {
  // Optimize product data for rendering performance
  const optimizedProducts = useOptimizedProducts(products);

  if (error) {
    return (
      <div className="border rounded-lg p-6 bg-destructive/10 border-destructive/20">
        <div className="text-destructive font-medium">Error loading products</div>
        <div className="text-sm text-muted-foreground mt-1">{error}</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="border rounded-lg p-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
        <div className="text-muted-foreground">Loading products...</div>
      </div>
    );
  }

  return (
    <>
      <RichTextStyles />
      <VirtualTable
        products={optimizedProducts}
        columns={columns}
        keyToName={keyToName}
        keyToType={keyToType}
        offset={offset}
        sort={sort}
        onChangeSort={onChangeSort}
        onRemoveColumn={onRemoveColumn}
      />
    </>
  );
}
