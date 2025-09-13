import React, { useState } from 'react';
import { TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronDown, ChevronUp } from "lucide-react";

interface Props {
  value: unknown[];
  cellKey: string;
}

const VISIBLE_ITEMS = 3;

export const MultiSelectCell: React.FC<Props> = ({ value, cellKey }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!value || value.length === 0) {
    return (
      <TableCell key={cellKey} className="w-40">
        <span className="text-muted-foreground text-xs">No items</span>
      </TableCell>
    );
  }

  const visibleItems = value.slice(0, VISIBLE_ITEMS);
  const remainingItems = value.slice(VISIBLE_ITEMS);
  const hasMoreItems = remainingItems.length > 0;

  return (
    <TableCell key={cellKey} className="w-40">
      <div className="flex flex-wrap gap-1">
        {visibleItems.map((item, idx) => (
          <Badge
            key={idx}
            variant="secondary"
            className="text-xs max-w-[120px]"
            title={String(item)}
          >
            <span className="truncate block">
              {String(item)}
            </span>
          </Badge>
        ))}
        
        {hasMoreItems && (
          <Popover open={isExpanded} onOpenChange={setIsExpanded}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-5 px-2 text-xs"
                title={`View all ${value.length} items`}
              >
                +{remainingItems.length}
                {isExpanded ? (
                  <ChevronUp className="ml-1 h-3 w-3" />
                ) : (
                  <ChevronDown className="ml-1 h-3 w-3" />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="start">
              <div className="space-y-2">
                <h4 className="text-sm font-medium">All Items ({value.length})</h4>
                <div className="h-[200px] w-full overflow-y-auto">
                  <div className="space-y-1">
                    {value.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-md bg-muted/50 hover:bg-muted"
                      >
                        <span className="text-sm break-words flex-1" title={String(item)}>
                          {String(item)}
                        </span>
                        <Badge variant="outline" className="text-xs ml-2 shrink-0">
                          #{idx + 1}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </TableCell>
  );
};