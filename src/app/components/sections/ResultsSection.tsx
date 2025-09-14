import { Loader2 } from 'lucide-react';
import React from 'react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { AttributeFieldType } from '../../enums/attribute';
import type { Product } from '../../types/product';
import type { InternalQuerySort } from '../../types/query-engine/common';
import ErrorBoundary from '../ErrorBoundary';
import PaginationControls from '../PaginationControls';
import ProductTable from '../ProductTable';

interface Props {
  loading: boolean;
  error: string | null;
  products: Product[];
  total: number;
  columns: string[];
  keyToName: Record<string, string>;
  keyToType: Record<string, AttributeFieldType>;
  offset: number;
  limit: number;
  sort?: InternalQuerySort;
  onRemoveColumn: (key: string) => void;
  onChangeSort: (sort?: InternalQuerySort) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onSetLimit: (limit: number) => void;
  onGoToPage: (page: number) => void;
}

const ResultsSection: React.FC<Props> = ({
  loading,
  error,
  products,
  total,
  columns,
  keyToName,
  keyToType,
  offset,
  limit,
  sort,
  onRemoveColumn,
  onChangeSort,
  onPrevPage,
  onNextPage,
  onSetLimit,
  onGoToPage,
}) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Results</CardTitle>
          <div className="flex items-center gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <Badge variant="outline" className="text-xs">
              {total.toLocaleString()} total
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ErrorBoundary level="component">
          <ProductTable
            error={error}
            loading={loading}
            products={products}
            columns={columns}
            keyToName={keyToName}
            keyToType={keyToType}
            offset={offset}
            onRemoveColumn={onRemoveColumn}
            sort={sort}
            onChangeSort={onChangeSort}
          />
        </ErrorBoundary>

        <ErrorBoundary level="component">
          <PaginationControls
            offset={offset}
            limit={limit}
            total={total}
            currentPage={Math.floor(offset / limit) + 1}
            totalPages={Math.max(1, Math.ceil(total / limit))}
            onPrev={onPrevPage}
            onNext={onNextPage}
            onSetLimit={onSetLimit}
            onGoToPage={onGoToPage}
          />
        </ErrorBoundary>
      </CardContent>
    </Card>
  );
};

export default ResultsSection;
