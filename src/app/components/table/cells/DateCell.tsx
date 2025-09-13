import React from 'react';
import { TableCell } from "@/components/ui/table";
import { Calendar } from "lucide-react";
import { formatCell } from "../../../utils/format";
import { AttributeFieldType } from "../../../enums/attribute";

interface Props {
  value: unknown;
  cellKey: string;
  fieldType: AttributeFieldType.DATE | AttributeFieldType.DATETIME;
}

export const DateCell: React.FC<Props> = ({ value, cellKey, fieldType }) => {
  const cellContent = formatCell(value, fieldType);

  // Create a more informative tooltip for numeric timestamps
  const tooltipText = typeof value === 'number'
    ? `${cellContent} (timestamp: ${value})`
    : String(value);

  return (
    <TableCell key={cellKey} className="w-40">
      <div className="flex items-center text-sm" title={tooltipText}>
        <Calendar className="mr-1 h-3 w-3 text-purple-600 flex-shrink-0" />
        <span className="truncate">{cellContent}</span>
      </div>
    </TableCell>
  );
};