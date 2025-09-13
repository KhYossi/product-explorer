import React from 'react';
import { TableCell } from "@/components/ui/table";
import { sanitizeHtml } from "../../../utils/format";

interface Props {
  value: string;
  cellKey: string;
}

export const RichTextCell: React.FC<Props> = ({ value, cellKey }) => {
  const safe = sanitizeHtml(value);
  
  return (
    <TableCell key={cellKey} className="min-w-0 w-80 max-w-2xl">
      <div 
        className="rich-text-content overflow-auto max-h-32 p-2 border rounded bg-muted/30"
        dangerouslySetInnerHTML={{ __html: safe }} 
      />
    </TableCell>
  );
};