'use client';

import { X, Eye } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import type { SavedView } from '../utils/api';

interface Props {
  views: SavedView[];
  onApply: (view: SavedView) => void;
  onDelete: (name: string) => void;
}

export default function SavedViews({ views, onApply, onDelete }: Props) {
  if (views.length === 0) {
    return (
      <div className="text-sm text-muted-foreground text-center py-4">
        No saved views yet. Save your current filter configuration to quickly access it later.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {views.map(v => (
        <div
          key={v.name}
          className="flex items-center justify-between p-3 border rounded-lg bg-muted/30"
        >
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-sm">{v.name}</span>
            <Badge variant="secondary" className="text-xs">
              {v.columns.length} columns
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            <Button onClick={() => onApply(v)} variant="outline" size="sm" className="text-xs h-7">
              Apply
            </Button>
            <Button
              onClick={() => onDelete(v.name)}
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
              aria-label={`Delete ${v.name}`}
              data-testid={`delete-view-${v.name}`}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
