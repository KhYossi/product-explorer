'use client';

import React from "react";
import type { FilterRule as FilterRuleType } from "../types/ui";
import { filterOperatorLabels } from "../constants/filterOperators";
import AttributeInput from "./AttributeInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

interface Props {
  rule: FilterRuleType;
  index: number;
  onUpdate: (patch: Partial<FilterRuleType>) => void;
  onRemove: () => void;
}

export const FilterRule: React.FC<Props> = ({ rule, index, onUpdate, onRemove }) => {
  return (
    <div className="border rounded-lg p-4 space-y-3 bg-muted/50">
      <div className="flex items-center justify-between">
        <Badge variant="outline" className="text-xs">
          Rule {index + 1}
        </Badge>
        <Button
          onClick={onRemove}
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 min-w-0">
        <div className="space-y-2 min-w-0">
          <Label className="text-sm font-medium">Attribute</Label>
          <AttributeInput
            value={rule.key}
            onChange={(val) => onUpdate({ key: val })}
          />
        </div>

        <div className="space-y-2 min-w-0">
          <Label className="text-sm font-medium">Operator</Label>
          <Select
            value={rule.operator}
            onValueChange={(value) => onUpdate({ operator: value as FilterRuleType["operator"] })}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select operator" />
            </SelectTrigger>
            <SelectContent className="w-full min-w-[200px] max-w-[300px]">
              {Object.entries(filterOperatorLabels).map(([value, label]) => (
                <SelectItem key={value} value={value} className="text-left">
                  <span className="truncate">{label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 min-w-0">
          <Label className="text-sm font-medium">Value</Label>
          {rule.operator === "$exists" ? (
            <Select
              value={rule.value || "false"}
              onValueChange={(value) => onUpdate({ value })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select value" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="true">true</SelectItem>
                <SelectItem value="false">false</SelectItem>
              </SelectContent>
            </Select>
          ) : (
            <Input
              value={rule.value}
              onChange={(e) => onUpdate({ value: e.target.value })}
              placeholder={rule.operator === "$in" ? "a,b,c" : "Enter value"}
              className="w-full"
            />
          )}
          {rule.operator === "$in" && (
            <p className="text-xs text-muted-foreground">
              Enter comma-separated values. Use true/false or null for booleans/nulls.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};