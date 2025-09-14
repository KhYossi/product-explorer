import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Save, RefreshCw, Zap } from "lucide-react";
import FilterPresets from "../FilterPresets";
import FilterBuilder from "../FilterBuilder";
import ColumnSelector from "../ColumnSelector";
import ErrorBoundary from "../ErrorBoundary";
import type { FilterPreset } from "../../constants/filterPresets";
import type { FilterRule } from "../../types/ui";

interface Props {
  searchSku: string;
  onSearchSkuChange: (value: string) => void;
  rules: FilterRule[];
  onAddRule: () => void;
  onUpdateRule: (idx: number, patch: Partial<FilterRule>) => void;
  onRemoveRule: (idx: number) => void;
  onApplyPreset: (preset: FilterPreset) => void;
  columns: string[];
  onToggleColumn: (key: string) => void;
  onOpenSaveDialog: () => void;
  onResetFilters: () => void;
  totalFilters: number;
}

const ControlsSection: React.FC<Props> = ({
  searchSku,
  onSearchSkuChange,
  rules,
  onAddRule,
  onUpdateRule,
  onRemoveRule,
  onApplyPreset,
  columns,
  onToggleColumn,
  onOpenSaveDialog,
  onResetFilters,
  totalFilters
}) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Filter Controls</CardTitle>
          <div className="flex items-center gap-2">
            <Button
              onClick={onResetFilters}
              variant="outline"
              size="sm"
              className="text-xs"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Reset
            </Button>
            <Button
              onClick={onOpenSaveDialog}
              variant="outline"
              size="sm"
              className="text-xs"
            >
              <Save className="h-3 w-3 mr-1" />
              Save Current View
            </Button>
            {totalFilters > 0 && (
              <Badge variant="secondary" className="text-xs">
                <Zap className="h-3 w-3 mr-1" />
                {totalFilters} active
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ErrorBoundary level="component">
          <FilterPresets onApplyPreset={onApplyPreset} />
        </ErrorBoundary>

        <div className="space-y-2">
          <Label htmlFor="search_sku">Search SKU</Label>
          <Input
            id="search_sku"
            value={searchSku}
            onChange={(e) => onSearchSkuChange(e.target.value)}
            placeholder="Search by SKU..."
          />
        </div>

        <ErrorBoundary level="component">
          <FilterBuilder
            rules={rules}
            onAddRule={onAddRule}
            onUpdateRule={onUpdateRule}
            onRemoveRule={onRemoveRule}
          />
        </ErrorBoundary>

        <ErrorBoundary level="component">
          <ColumnSelector
            columns={columns}
            onToggleColumn={onToggleColumn}
          />
        </ErrorBoundary>
      </CardContent>
    </Card>
  );
};

export default ControlsSection;