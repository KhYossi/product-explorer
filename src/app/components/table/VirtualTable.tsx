import React, { memo, useRef, useEffect, useState } from 'react';

import { useVirtualScrolling } from '@/app/hooks';
import { Table, TableBody } from '@/components/ui/table';

import type { AttributeFieldType } from '../../enums/attribute';
import type { OptimizedProduct } from '../../hooks/useOptimizedProducts';
import type { InternalQuerySort } from '../../types/query-engine/common';

import { ProductRow } from './ProductRow';
import { ProductTableHeader } from './ProductTableHeader';

// Virtual scrolling configuration
const MIN_ROW_HEIGHT = 40; // Increased to account for larger content
const BUFFER_SIZE = 15; // Larger buffer for variable heights
const CONTAINER_MAX_HEIGHT = 70; // vh

interface Props {
  products: OptimizedProduct[];
  columns: string[];
  keyToName: Record<string, string>;
  keyToType: Record<string, AttributeFieldType>;
  offset: number;
  sort?: InternalQuerySort;
  onChangeSort: (sort?: InternalQuerySort) => void;
  onRemoveColumn: (key: string) => void;
}

export const VirtualTable = memo<Props>(
  ({ products, columns, keyToName, keyToType, offset, sort, onChangeSort, onRemoveColumn }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [containerHeight, setContainerHeight] = useState(500);

    // Simple container height measurement
    useEffect(() => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.height > 0) {
          setContainerHeight(Math.max(300, rect.height - 50)); // Account for header
        }
      }
    }, [products.length]);

    const { startIndex, endIndex, offsetY, totalHeight, isVirtual, handleScroll } =
      useVirtualScrolling({
        itemCount: products.length,
        itemHeight: MIN_ROW_HEIGHT,
        containerHeight,
        bufferSize: BUFFER_SIZE,
      });

    // Get visible products
    const visibleProducts = isVirtual ? products.slice(startIndex, endIndex) : products;

    if (products.length === 0) {
      return (
        <div className="border rounded-lg p-12 text-center text-muted-foreground">
          <div className="text-lg mb-2">No products found</div>
          <div className="text-sm">Try adjusting your filters or search criteria</div>
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        className="table-container border rounded-lg overflow-auto w-full"
        style={{ maxHeight: `${CONTAINER_MAX_HEIGHT}vh` }}
        onScroll={handleScroll}
      >
        <div style={{ minWidth: `${Math.max(800, columns.length * 160 + 200)}px` }}>
          {isVirtual ? (
            // Virtual scrolled table for large datasets
            <>
              <Table style={{ width: '100%', tableLayout: 'fixed' }}>
                <ProductTableHeader
                  columns={columns}
                  keyToName={keyToName}
                  sort={sort}
                  onChangeSort={onChangeSort}
                  onRemoveColumn={onRemoveColumn}
                  className="sticky top-0 z-10 bg-background"
                />
              </Table>
              <div style={{ height: totalHeight, position: 'relative' }}>
                <div style={{ transform: `translateY(${offsetY}px)` }}>
                  <Table style={{ width: '100%', tableLayout: 'fixed' }}>
                    <TableBody>
                      {visibleProducts.map((product, idx) => (
                        <ProductRow
                          key={`${product.id}-${startIndex + idx}`}
                          product={product}
                          index={startIndex + idx}
                          offset={offset}
                          columns={columns}
                          keyToType={keyToType}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          ) : (
            // Regular table for small datasets
            <Table style={{ width: '100%', tableLayout: 'fixed' }}>
              <ProductTableHeader
                columns={columns}
                keyToName={keyToName}
                sort={sort}
                onChangeSort={onChangeSort}
                onRemoveColumn={onRemoveColumn}
                className="sticky top-0 z-10 bg-background"
              />
              <TableBody>
                {visibleProducts.map((product, idx) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    index={idx}
                    offset={offset}
                    columns={columns}
                    keyToType={keyToType}
                  />
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    );
  }
);

VirtualTable.displayName = 'VirtualTable';
