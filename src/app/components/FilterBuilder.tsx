'use client';

import React from "react";
import type {FilterRule} from "../types/ui";
import {FilterRule as FilterRuleComponent} from "./FilterRule";
import {Button} from "@/components/ui/button";
import {Plus} from "lucide-react";

interface Props {
    rules: FilterRule[];
    onAddRule: () => void;
    onUpdateRule: (idx: number, patch: Partial<FilterRule>) => void;
    onRemoveRule: (idx: number) => void;
}

const FilterBuilder = React.memo<Props>(({rules, onAddRule, onUpdateRule, onRemoveRule}) => {
    const canAddMore = rules.length < 30;
    return (
        <div className="space-y-4">
            <Button
                onClick={onAddRule}
                variant="outline"
                size="sm"
                className="w-full"
                disabled={!canAddMore}
            >
                <Plus className="h-4 w-4 mr-2"/>
                Add Filter Rule {!canAddMore && '(Max 30)'}
            </Button>

            {rules.length === 0 && (
                <div className="text-sm text-muted-foreground text-center py-4">
                    No filter rules defined. Click the button above to add your first filter.
                </div>
            )}

            {rules.map((rule, idx) => (
                <FilterRuleComponent
                    key={idx}
                    rule={rule}
                    index={idx}
                    onUpdate={(patch) => onUpdateRule(idx, patch)}
                    onRemove={() => onRemoveRule(idx)}
                />
            ))}
        </div>
    );
});

FilterBuilder.displayName = "FilterBuilder";

export default FilterBuilder;
