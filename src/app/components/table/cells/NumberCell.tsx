import React from 'react';
import { TableCell } from "@/components/ui/table";
import { Hash } from "lucide-react";
import { formatCell } from "../../../utils/format";
import { AttributeFieldType } from "../../../enums/attribute";

interface Props {
  value: unknown;
  cellKey: string;
}

export const NumberCell: React.FC<Props> = ({ value, cellKey }) => {
  const cellContent = formatCell(value, AttributeFieldType.NUMBER);
  
  return (
    <TableCell key={cellKey} className="w-40">
      <div className="flex items-center text-sm" title={String(cellContent)}>
        <Hash className="mr-1 h-3 w-3 text-blue-600 flex-shrink-0" />
        <span className="truncate font-mono">{cellContent}</span>
      </div>
    </TableCell>
  );
};