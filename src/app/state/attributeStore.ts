import { SupplierAttribute } from "../types/attribute";
import { fetchAttributes } from "../utils/api";
import type { SupplierAttributeQuery } from "../types/query-engine/attribute";
import { useSyncExternalStore } from "react";

// Lightweight attribute state management with caching and subscription
// - Caches attributes by key for quick lookup and stable column labels/types
// - Provides search (API-backed) and ensureKeys helpers
// - Exposes useAttributeMap hook for consumers to read the cache reactively

type AttributeState = {
  byKey: Record<string, SupplierAttribute>;
};

const state: AttributeState = {
  byKey: {},
};

const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): AttributeState {
  return state;
}

export function useAttributeMap(): Record<string, SupplierAttribute> {
  const snap = useSyncExternalStore(subscribe, () => getSnapshot());
  return snap.byKey;
}

function upsertAttributes(items: SupplierAttribute[]) {
  let changed = false;
  for (const a of items) {
    const existing = state.byKey[a.key];
    if (!existing || existing.updatedAt !== a.updatedAt) {
      state.byKey[a.key] = a;
      changed = true;
    }
  }
  if (changed) emit();
}

export async function ensureAttributeKeys(keys: string[]): Promise<void> {
  const missing = keys.filter((k) => k && !state.byKey[k]);
  if (missing.length === 0) return;
  const query: SupplierAttributeQuery = {
    filter: { key: { $in: missing } },
    pagination: { offset: 0, limit: Math.max(30, missing.length) },
  };
  const res = await fetchAttributes(query);
  upsertAttributes(res.data);
}

export type AttributeSearchResult = { items: SupplierAttribute[]; total: number };

// Simple in-memory cache for search pages keyed by query|offset|limit
const searchCache: Record<string, AttributeSearchResult> = {};

export async function searchAttributes(q: string, limit = 30, offset = 0): Promise<AttributeSearchResult> {
  const trimmed = q.trim();
  const key = `${trimmed}|${offset}|${limit}`;
  if (searchCache[key]) return searchCache[key];

  if (!trimmed) {
    const res = await fetchAttributes({ pagination: { offset, limit }, sort: { field: "name", order: "ASC" } });
    upsertAttributes(res.data);
    const out = { items: res.data, total: res.total };
    searchCache[key] = out;
    return out;
  }

  // Perform API-backed search on both name and key and merge results for this page
  const [byName, byKey] = await Promise.all([
    fetchAttributes({ filter: { name: { $regex: trimmed } }, pagination: { offset, limit }, sort: { field: "name", order: "ASC" } }),
    fetchAttributes({ filter: { key: { $regex: trimmed } }, pagination: { offset, limit }, sort: { field: "name", order: "ASC" } }),
  ]);

  const map: Record<string, SupplierAttribute> = {};
  for (const a of byName.data) map[a.key] = a;
  for (const a of byKey.data) map[a.key] = a;
  const items = Object.values(map).slice(0, limit);
  upsertAttributes(items);

  // Best-effort total: union could exceed either total; show the max as a hint
  const total = Math.max(byName.total, byKey.total);
  const out = { items, total };
  searchCache[key] = out;
  return out;
}
