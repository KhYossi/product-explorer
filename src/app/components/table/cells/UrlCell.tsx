import { ExternalLink } from 'lucide-react';
import React from 'react';

import { TableCell } from '@/components/ui/table';

interface Props {
  value: string;
  cellKey: string;
}

export const UrlCell: React.FC<Props> = ({ value, cellKey }) => {
  if (!value) {
    return <TableCell key={cellKey} className="w-40" />;
  }

  try {
    const url = new URL(value.startsWith('http') ? value : `https://${value}`);
    return (
      <TableCell key={cellKey} className="w-40">
        <a
          href={url.toString()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm truncate"
          title={url.toString()}
        >
          <span className="truncate">{url.hostname}</span>
          <ExternalLink className="ml-1 h-3 w-3 flex-shrink-0" />
        </a>
      </TableCell>
    );
  } catch {
    return (
      <TableCell key={cellKey} className="w-40">
        <div className="truncate overflow-hidden text-ellipsis text-sm" title={value}>
          {value}
        </div>
      </TableCell>
    );
  }
};
