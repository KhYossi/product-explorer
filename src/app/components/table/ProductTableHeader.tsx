import { X } from 'lucide-react';
import React, { memo } from 'react';

import { Button } from '@/components/ui/button';
import { TableHead, TableHeader, TableRow } from '@/components/ui/table';

import type { InternalQuerySort } from '../../types/query-engine/common';

import { SortButton } from './SortButton';

interface Props {
  columns: string[];
  keyToName: Record<string, string>;
  sort?: InternalQuerySort;
  onChangeSort: (sort?: InternalQuerySort) => void;
  onRemoveColumn: (key: string) => void;
  className?: string;
}

export const ProductTableHeader = memo<Props>(
  ({ columns, keyToName, sort, onChangeSort, onRemoveColumn, className = '' }) => (
    <TableHeader className={className}>
      <TableRow>
        <TableHead className="w-12">#</TableHead>
        <TableHead className="w-32">
          <div className="flex items-center">
            SKU
            <SortButton field="skuId" sort={sort} onChangeSort={onChangeSort} />
          </div>
        </TableHead>
        <TableHead className="w-28">
          <div className="flex items-center">
            Created
            <SortButton field="createdAt" sort={sort} onChangeSort={onChangeSort} />
          </div>
        </TableHead>
        <TableHead className="w-28">
          <div className="flex items-center">
            Updated
            <SortButton field="updatedAt" sort={sort} onChangeSort={onChangeSort} />
          </div>
        </TableHead>
        {columns.map(c => (
          <TableHead key={c} className="w-40">
            <div className="flex items-center justify-between group">
              <div className="flex items-center min-w-0 flex-1">
                <span className="capitalize truncate" title={keyToName[c] ?? c}>
                  {keyToName[c] ?? c}
                </span>
                <SortButton field={`attributes.${c}`} sort={sort} onChangeSort={onChangeSort} />
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                aria-label={`Remove column ${keyToName[c] ?? c}`}
                onClick={() => onRemoveColumn(c)}
                title="Remove column"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  )
);

ProductTableHeader.displayName = 'ProductTableHeader';
