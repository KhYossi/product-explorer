'use client';

import { useEffect, useMemo, useState } from "react";
import { useDebounce } from "../hooks/useDebounce";
import { searchAttributes } from "../state/attributeStore";

interface Props {
  columns: string[];
  onToggleColumn: (key: string) => void;
}

export default function ColumnSelector({ columns, onToggleColumn }: Props) {
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 300);
  const [items, setItems] = useState<{ key: string; name: string }[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [offset, setOffset] = useState(0);
  const limit = 30;

  useEffect(() => {
    // reset paging when search changes
    setOffset(0);
  }, [debounced]);

  useEffect(() => {
    let aborted = false;
    async function run() {
      try {
        const { items: found, total } = await searchAttributes(debounced, limit, offset);
        if (!aborted) {
          setItems(found.map((a) => ({ key: a.key, name: a.name })));
          setTotal(total);
        }
      } catch (e) {
        if (!aborted) {
          setItems([]);
          setTotal(0);
        }
      }
    }
    void run();
    return () => { aborted = true; };
  }, [debounced, offset]);

  const pageInfo = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const currentPage = Math.min(totalPages, Math.floor(offset / limit) + 1);
    return { currentPage, totalPages };
  }, [offset, total]);

  return (
    <div>
      <label className="block text-sm">Columns</label>
      <div className="flex items-center gap-2 mb-2">
        <input
          aria-label="Search columns"
          placeholder="Search columns..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border rounded px-2 py-1 text-white w-64"
        />
        <span className="text-xs text-gray-500">{items.length} results (page {pageInfo.currentPage} of {pageInfo.totalPages}){total ? ` of ~${total}` : ""}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((a) => (
          <button
            key={a.key}
            onClick={() => onToggleColumn(a.key)}
            className={`px-2 py-1 rounded border ${columns.includes(a.key) ? "bg-neutral-700 text-white" : ""}`}
            title={a.key}
          >
            {a.name}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 mt-2">
        <button
          className="px-2 py-1 border rounded disabled:opacity-50"
          onClick={() => setOffset((o) => Math.max(0, o - limit))}
          disabled={offset === 0}
        >
          Prev
        </button>
        <span className="text-xs">Page {pageInfo.currentPage} / {pageInfo.totalPages}</span>
        <button
          className="px-2 py-1 border rounded disabled:opacity-50"
          onClick={() => setOffset((o) => (o + limit >= total ? o : o + limit))}
          disabled={offset + limit >= total}
        >
          Next
        </button>
      </div>
      <p className="text-xs mt-1">Showing base columns (skuId, createdAt, updatedAt) plus selected attributes.</p>
    </div>
  );
}
