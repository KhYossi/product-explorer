'use client';

import type { FilterRule } from "../types/ui";
import AttributeInput from "./AttributeInput";

interface Props {
  rules: FilterRule[];
  onAddRule: () => void;
  onUpdateRule: (idx: number, patch: Partial<FilterRule>) => void;
  onRemoveRule: (idx: number) => void;
}

export default function FilterBuilder({ rules, onAddRule, onUpdateRule, onRemoveRule }: Props) {
  return (
    <div className="space-y-2">
      <button onClick={onAddRule} className="px-3 py-2 border rounded">Add Attribute Filter</button>

      {rules.map((rule, idx) => (
        <div key={idx} className="flex flex-wrap items-center gap-2">
          <div>
            <label className="block text-sm">Attribute</label>
            <AttributeInput
              value={rule.key}
              onChange={(val) => onUpdateRule(idx, { key: val })}
            />
          </div>
          <div>
            <label className="block text-sm">Operator</label>
            <select
              value={rule.operator}
              onChange={(e) => onUpdateRule(idx, { operator: e.target.value as FilterRule["operator"] })}
              className="border rounded px-2 py-1 text-white bg-black"
            >
              <option value="$eq">= (equals)</option>
              <option value="$ne">≠ (not equals)</option>
              <option value="$regex">contains</option>
              <option value="$gt">&gt;</option>
              <option value="$gte">&gt;=</option>
              <option value="$lt">&lt;</option>
              <option value="$lte">&lt;=</option>
              <option value="$in">in (comma separated)</option>
              <option value="$exists">exists (true/false)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm">Value</label>
            {rule.operator === "$exists" ? (
              <select
                value={rule.value || "false"}
                onChange={(e) => onUpdateRule(idx, { value: e.target.value })}
                className="border rounded px-2 py-1 text-white bg-black"
              >
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            ) : (
              <input
                value={rule.value}
                onChange={(e) => onUpdateRule(idx, { value: e.target.value })}
                placeholder={rule.operator === "$in" ? "a,b,c" : "value"}
                className="border rounded px-2 py-1 text-white"
              />
            )}
            {rule.operator === "$in" && (
              <p className="text-xs text-gray-400 mt-1">Enter comma-separated values. Use true/false or null for booleans/nulls.</p>
            )}
          </div>
          <button onClick={() => onRemoveRule(idx)} className="px-2 py-2 border rounded">Remove</button>
        </div>
      ))}
    </div>
  );
}
