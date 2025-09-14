import React from 'react';

import { TableCell } from '@/components/ui/table';

import { AttributeFieldType } from '../../../enums/attribute';
import { formatCell } from '../../../utils/format';

interface Props {
  value: unknown;
  cellKey: string;
}

export const NumberCell: React.FC<Props> = ({ value, cellKey }) => {
  const cellContent = formatCell(value, AttributeFieldType.NUMBER);

  return (
    <TableCell key={cellKey} className="w-40">
      <div className="flex items-center text-sm" title={String(cellContent)}>
        <span className="truncate font-mono">{cellContent}</span>
      </div>
    </TableCell>
  );
};
