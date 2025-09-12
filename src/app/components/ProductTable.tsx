'use client';

import type { RefObject } from "react";
import type { Product } from "../types/product";
import { AttributeFieldType } from "../enums/attribute";
import { formatCell, sanitizeHtml } from "../utils/format";
import type { InternalQuerySort } from "../types/query-engine/common";

interface Props {
  listRef: RefObject<HTMLDivElement>;
  error: string | null;
  loading: boolean;
  products: Product[];
  columns: string[];
  keyToName: Record<string, string>;
  keyToType: Record<string, AttributeFieldType>;
  offset: number;
  onRemoveColumn: (key: string) => void;
  sort?: InternalQuerySort;
  onChangeSort: (sort?: InternalQuerySort) => void;
}

export default function ProductTable({
  listRef,
  error,
  loading,
  products,
  columns,
  keyToName,
  keyToType,
  offset,
  onRemoveColumn,
  sort,
  onChangeSort,
}: Props) {
  function nextSort(field: string): InternalQuerySort | undefined {
    if (!sort || sort.field !== field) return { field, order: "ASC" };
    if (sort.order === "ASC") return { field, order: "DESC" };
    return undefined;
  }
  function renderSortButton(field: string) {
    const isActive = sort?.field === field;
    const arrow = !isActive ? "⇅" : sort?.order === "ASC" ? "↑" : "↓";
    return (
      <button
        className={`text-xs px-1 border rounded ${isActive ? "bg-neutral-700 text-white" : ""}`}
        title="Sort"
        aria-label={`Sort by ${field}`}
        onClick={() => onChangeSort(nextSort(field))}
      >
        {arrow}
      </button>
    );
  }

  return (
    <section ref={listRef} className="border rounded overflow-auto" style={{ maxHeight: "70vh" }}>
      {error && <div className="p-2 bg-red-50 text-red-700">{error}</div>}
      {loading ? (
        <div className="p-4">Loading...</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="p-2">#</th>
              <th className="p-2">
                <div className="inline-flex items-center gap-2">
                  <span>SKU</span>
                  {renderSortButton("skuId")}
                </div>
              </th>
              <th className="p-2">
                <div className="inline-flex items-center gap-2">
                  <span>Created</span>
                  {renderSortButton("createdAt")}
                </div>
              </th>
              <th className="p-2">
                <div className="inline-flex items-center gap-2">
                  <span>Updated</span>
                  {renderSortButton("updatedAt")}
                </div>
              </th>
              {columns.map((c) => (
                <th key={c} className="p-2 capitalize">
                  <div className="relative group inline-flex items-center gap-2">
                    <span>{keyToName[c] ?? c}</span>
                    {renderSortButton(`attributes.${c}`)}
                    <button
                      aria-label={`Remove column ${keyToName[c] ?? c}`}
                      onClick={() => onRemoveColumn(c)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-xs px-1 rounded border"
                      title="Remove column"
                    >
                      ×
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((p, idx) => (
              <tr key={p.id} className="border-b hover:bg-gray-500">
                <td className="p-2">{offset + idx + 1}</td>
                <td className="p-2">{p.skuId}</td>
                <td className="p-2">{new Date(p.createdAt).toLocaleString()}</td>
                <td className="p-2">{new Date(p.updatedAt).toLocaleString()}</td>
                {columns.map((c) => {
                  const attr = p.attributes.find((a) => a.key === c);
                  const val = attr?.value as unknown;
                  if (keyToType[c] === AttributeFieldType.RICH_TEXT && typeof val === "string") {
                    const safe = sanitizeHtml(val);
                    return (
                      <td key={c} className="p-2">
                        <span dangerouslySetInnerHTML={{ __html: safe }} />
                      </td>
                    );
                  }
                  return <td key={c} className="p-2">{formatCell(val)}</td>;
                })}
              </tr>
            ))}
            {!products.length && (
              <tr>
                <td colSpan={4 + columns.length} className="p-4 text-center">
                  No products found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </section>
  );
}
