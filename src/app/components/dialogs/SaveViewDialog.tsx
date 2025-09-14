/**
 * Save View Dialog Component
 *
 * A modal dialog for saving the current filter configuration as a named view.
 * Includes a summary of what will be saved and proper validation.
 */

import React from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  /** Whether the dialog is open */
  open: boolean;

  /** Current view name being entered */
  viewName: string;

  /** Number of filter rules to save */
  rulesCount: number;

  /** SKU search term to save (if any) */
  searchSku: string;

  /** Number of selected columns to save */
  columnsCount: number;

  /** Callback when dialog open state changes */
  onOpenChange: (open: boolean) => void;

  /** Callback when view name changes */
  onViewNameChange: (name: string) => void;

  /** Callback to save the view */
  onSave: () => void;

  /** Callback to cancel saving */
  onCancel: () => void;
}

const SaveViewDialog: React.FC<Props> = ({
  open,
  viewName,
  rulesCount,
  searchSku,
  columnsCount,
  onOpenChange,
  onViewNameChange,
  onSave,
  onCancel,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && viewName.trim()) {
      onSave();
    }
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Save Current View</DialogTitle>
          <DialogDescription>
            Give your current filter configuration a name so you can easily access it later.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="view-name">View Name</Label>
            <Input
              id="view-name"
              placeholder="e.g. High Value Products"
              value={viewName}
              onChange={e => onViewNameChange(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
          </div>

          <div className="text-sm text-muted-foreground space-y-1">
            <p>This will save:</p>
            <ul className="ml-4 space-y-1 list-disc">
              <li>
                {rulesCount} filter rule{rulesCount !== 1 ? 's' : ''}
              </li>
              {searchSku && <li>SKU search: &quot;{searchSku}&quot;</li>}
              <li>
                {columnsCount} selected column{columnsCount !== 1 ? 's' : ''}
              </li>
            </ul>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={onSave} disabled={!viewName.trim()}>
            Save View
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SaveViewDialog;
