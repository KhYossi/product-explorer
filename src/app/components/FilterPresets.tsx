import { Zap } from 'lucide-react';
import React from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { FILTER_PRESETS, type FilterPreset } from '../constants/filterPresets';

interface FilterPresetsProps {
  onApplyPreset: (preset: FilterPreset) => void;
}

const FilterPresets = React.memo<FilterPresetsProps>(({ onApplyPreset }) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Zap className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium">Quick Presets</span>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {FILTER_PRESETS.map(preset => (
          <Button
            key={preset.id}
            onClick={() => onApplyPreset(preset)}
            variant="outline"
            size="sm"
            className="justify-start h-9 font-normal"
            title={preset.description}
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-sm">{preset.name}</span>
              <Badge variant="secondary" className="text-xs">
                {preset.rules.length} rules
              </Badge>
            </div>
          </Button>
        ))}
      </div>
    </div>
  );
});

FilterPresets.displayName = 'FilterPresets';

export default FilterPresets;
