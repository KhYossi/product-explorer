'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useState, useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { PAGINATION } from '../constants/app';

interface Props {
  offset: number;
  total: number;
  limit: number;
  currentPage: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
  onSetLimit: (limit: number) => void;
  onGoToPage: (page: number) => void;
}

export default function PaginationControls({
  offset,
  total,
  limit,
  currentPage,
  totalPages,
  onPrev,
  onNext,
  onSetLimit,
  onGoToPage,
}: Props) {
  const [pageInput, setPageInput] = useState(currentPage.toString());
  const startItem = offset + 1;
  const endItem = Math.min(offset + limit, total);

  // Sync pageInput with currentPage when it changes externally
  useEffect(() => {
    setPageInput(currentPage.toString());
  }, [currentPage]);

  const handlePageInputChange = (value: string) => {
    setPageInput(value);
  };

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const page = parseInt(pageInput);
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
      onGoToPage(page);
    } else {
      // Reset to current page if invalid
      setPageInput(currentPage.toString());
    }
  };

  const handleLimitChange = (value: string) => {
    const newLimit = parseInt(value);
    if (!isNaN(newLimit)) {
      onSetLimit(newLimit);
    }
  };

  const goToFirstPage = () => onGoToPage(1);
  const goToLastPage = () => onGoToPage(totalPages);

  return (
    <div className="flex flex-col gap-4 p-4 border rounded-lg bg-muted/30">
      {/* Top Row: Info and Per-page selector */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{total.toLocaleString()}</span> total
            products
          </div>
          {total > 0 && (
            <div className="text-sm text-muted-foreground">
              Showing{' '}
              <span className="font-medium text-foreground">
                {startItem.toLocaleString()}-{endItem.toLocaleString()}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Per page:</span>
          <Select value={limit.toString()} onValueChange={handleLimitChange}>
            <SelectTrigger className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGINATION.PAGE_SIZE_OPTIONS.map(size => (
                <SelectItem key={size} value={size.toString()}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Bottom Row: Navigation controls */}
      <div className="flex items-center justify-center gap-4">
        {/* First/Last page buttons */}
        <div className="flex items-center gap-1">
          <Button
            disabled={currentPage === 1}
            onClick={goToFirstPage}
            variant="outline"
            size="sm"
            title="First page"
          >
            <ChevronsLeft className="h-3 w-3" />
          </Button>
          <Button
            disabled={currentPage === 1}
            onClick={onPrev}
            variant="outline"
            size="sm"
            className="flex items-center gap-1"
          >
            <ChevronLeft className="h-3 w-3" />
            Previous
          </Button>
        </div>

        {/* Page input and info */}
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">Page</span>
          <form onSubmit={handlePageInputSubmit} className="flex items-center gap-2">
            <Input
              type="text"
              value={pageInput}
              onChange={e => handlePageInputChange(e.target.value)}
              onBlur={handlePageInputSubmit}
              className="w-16 h-8 text-center"
              min="1"
              max={totalPages}
            />
            <span className="text-sm text-muted-foreground">of {totalPages.toLocaleString()}</span>
          </form>
        </div>

        {/* Next/Last page buttons */}
        <div className="flex items-center gap-1">
          <Button
            disabled={currentPage === totalPages}
            onClick={onNext}
            variant="outline"
            size="sm"
            className="flex items-center gap-1"
          >
            Next
            <ChevronRight className="h-3 w-3" />
          </Button>
          <Button
            disabled={currentPage === totalPages}
            onClick={goToLastPage}
            variant="outline"
            size="sm"
            title="Last page"
          >
            <ChevronsRight className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
