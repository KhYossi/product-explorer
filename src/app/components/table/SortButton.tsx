import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';
import React from 'react';

import { Button } from '@/components/ui/button';

import type { InternalQuerySort } from '../../types/query-engine/common';

interface Props {
  field: string;
  sort?: InternalQuerySort;
  onChangeSort: (sort?: InternalQuerySort) => void;
}

export const SortButton: React.FC<Props> = ({ field, sort, onChangeSort }) => {
  function nextSort(): InternalQuerySort | undefined {
    if (!sort || sort.field !== field) {
      return { field, order: 'ASC' };
    }
    if (sort.order === 'ASC') {
      return { field, order: 'DESC' };
    }
    return undefined;
  }

  const isActive = sort?.field === field;
  const SortIcon = !isActive ? ArrowUpDown : sort?.order === 'ASC' ? ArrowUp : ArrowDown;

  return (
    <Button
      variant={isActive ? 'default' : 'ghost'}
      size="sm"
      className="h-6 w-6 p-0 ml-1"
      title="Sort"
      aria-label={`Sort by ${field}`}
      onClick={() => onChangeSort(nextSort())}
    >
      <SortIcon className="h-3 w-3" />
    </Button>
  );
};
