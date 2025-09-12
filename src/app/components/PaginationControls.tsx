'use client';

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props {
  offset: number;
  total: number;
  limit: number;
  currentPage: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}

export default function PaginationControls({ offset, total, limit, currentPage, totalPages, onPrev, onNext }: Props) {
  const startItem = offset + 1;
  const endItem = Math.min(offset + limit, total);

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
      <div className="flex items-center gap-4">
        <div className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{total}</span> total products
        </div>
        {total > 0 && (
          <div className="text-sm text-muted-foreground">
            Showing <span className="font-medium text-foreground">{startItem}-{endItem}</span>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Page</span>
          <Badge variant="outline" className="font-mono">
            {currentPage} / {totalPages}
          </Badge>
        </div>
        
        <div className="flex items-center gap-1">
          <Button
            disabled={offset === 0}
            onClick={onPrev}
            variant="outline"
            size="sm"
            className="flex items-center gap-1"
          >
            <ChevronLeft className="h-3 w-3" />
            Previous
          </Button>
          <Button
            disabled={offset + limit >= total}
            onClick={onNext}
            variant="outline"
            size="sm"
            className="flex items-center gap-1"
          >
            Next
            <ChevronRight className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
