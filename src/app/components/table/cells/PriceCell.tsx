import { DollarSign } from 'lucide-react';
import React from 'react';

import { TableCell } from '@/components/ui/table';

import { AttributeFieldType } from '../../../enums/attribute';
import { formatCell } from '../../../utils/format';

interface Props {
  value: unknown;
  cellKey: string;
}

export const PriceCell: React.FC<Props> = ({ value, cellKey }) => {
  const cellContent = formatCell(value, AttributeFieldType.PRICE);

  return (
    <TableCell key={cellKey} className="w-40">
      <div className="flex items-center text-sm" title={String(cellContent)}>
        <DollarSign className="mr-1 h-3 w-3 text-green-600 flex-shrink-0" />
        <span className="truncate font-medium">{cellContent}</span>
      </div>
    </TableCell>
  );
};
