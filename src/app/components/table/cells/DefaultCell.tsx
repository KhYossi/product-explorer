import React from 'react';
import { TableCell } from "@/components/ui/table";
import { formatCell } from "../../../utils/format";
import { AttributeFieldType } from "../../../enums/attribute";

interface Props {
  value: unknown;
  cellKey: string;
  fieldType?: AttributeFieldType;
}

export const DefaultCell: React.FC<Props> = ({ value, cellKey, fieldType }) => {
  const cellContent = formatCell(value, fieldType);
  const fullContent = String(value || '');
  
  if (fieldType === AttributeFieldType.LONG_TEXT) {
    return (
      <TableCell key={cellKey} className="w-40">
        <div className="text-sm" title={fullContent}>
          <span className="truncate block">{cellContent}</span>
        </div>
      </TableCell>
    );
  }
  
  return (
    <TableCell key={cellKey} className="w-40">
      <div className="truncate overflow-hidden text-ellipsis text-sm" title={String(cellContent)}>
        {cellContent}
      </div>
    </TableCell>
  );
};