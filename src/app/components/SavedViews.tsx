'use client';

import type { SavedView } from "../utils/api";

interface Props {
  views: SavedView[];
  onApply: (view: SavedView) => void;
  onDelete: (name: string) => void;
}

export default function SavedViews({ views, onApply, onDelete }: Props) {
  return (
    <div>
      <label className="block text-sm">Saved Views</label>
      <div className="flex flex-wrap gap-2 items-center">
        {views.map((v) => (
          <div key={v.name} className="flex items-center gap-2 border rounded px-2 py-1">
            <button onClick={() => onApply(v)} className="underline">
              {v.name}
            </button>
            <button onClick={() => onDelete(v.name)} aria-label={`Delete ${v.name}`}>
              &times;
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
