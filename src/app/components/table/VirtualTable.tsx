import React, {memo, useCallback, useState} from 'react';
import {Table, TableBody} from "@/components/ui/table";
import {ProductTableHeader} from './ProductTableHeader';
import {ProductRow} from './ProductRow';
import {useVirtualScrolling} from '@/app/hooks';
import type {InternalQuerySort} from "../../types/query-engine/common";
import type {AttributeFieldType} from "../../enums/attribute";
import type {OptimizedProduct} from "../../hooks/useOptimizedProducts";

// Virtual scrolling configuration
const ROW_HEIGHT = 60;
const BUFFER_SIZE = 5;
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
  containerRef?: (node: HTMLDivElement | null) => void;
}

export const VirtualTable = memo<Props>(({
  products,
  columns,
  keyToName,
  keyToType,
  offset,
  sort,
  onChangeSort,
  onRemoveColumn,
  containerRef
}) => {
  const [containerHeight, setContainerHeight] = useState(0);

  // Virtual scrolling logic
  const {
    startIndex,
    endIndex,
    offsetY,
    totalHeight,
    isVirtual,
    handleScroll
  } = useVirtualScrolling({
    itemCount: products.length,
    itemHeight: ROW_HEIGHT,
    containerHeight,
    bufferSize: BUFFER_SIZE
  });

  // Container measurement
  const measureContainer = useCallback((node: HTMLDivElement | null) => {
    if (containerRef) {
      containerRef(node);
    }

    if (node) {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setContainerHeight(entry.contentRect.height);
        }
      });
      observer.observe(node);
      return () => observer.disconnect();
    }
  }, [containerRef]);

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
      ref={measureContainer}
      className="table-container border rounded-lg overflow-y-auto overflow-x-auto"
      style={{ maxHeight: `${CONTAINER_MAX_HEIGHT}vh` }}
      onScroll={handleScroll}
    >
      {isVirtual ? (
        // Virtual scrolled table for large datasets
        <div style={{ height: totalHeight, position: 'relative' }}>
          {/* Fixed header */}
          <Table className="table-fixed w-full">
            <ProductTableHeader
              columns={columns}
              keyToName={keyToName}
              sort={sort}
              onChangeSort={onChangeSort}
              onRemoveColumn={onRemoveColumn}
              className="sticky top-0 z-10 bg-background"
            />
          </Table>

          {/* Virtual scrolled rows */}
          <div style={{ transform: `translateY(${offsetY}px)` }}>
            <Table className="table-fixed w-full">
              <TableBody>
                {visibleProducts.map((product, idx) => (
                  <ProductRow
                    key={product.id}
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
      ) : (
        // Regular table for small datasets
        <Table className="table-fixed w-full">
          <ProductTableHeader
            columns={columns}
            keyToName={keyToName}
            sort={sort}
            onChangeSort={onChangeSort}
            onRemoveColumn={onRemoveColumn}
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
  );
});

VirtualTable.displayName = 'VirtualTable';