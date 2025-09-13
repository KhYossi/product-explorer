import React from 'react';
import { TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface Props {
  value: unknown[];
  cellKey: string;
}

export const MultiSelectCell: React.FC<Props> = ({ value, cellKey }) => {
  return (
    <TableCell key={cellKey} className="w-40">
      <div className="flex flex-wrap gap-1">
        {value.slice(0, 3).map((item, idx) => (
          <Badge key={idx} variant="secondary" className="text-xs">
            {String(item)}
          </Badge>
        ))}
        {value.length > 3 && (
          <Badge variant="outline" className="text-xs">
            +{value.length - 3}
          </Badge>
        )}
      </div>
    </TableCell>
  );
};