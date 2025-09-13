'use client';

import type { RefObject } from "react";
import type { Product } from "../types/product";
import { AttributeFieldType } from "../enums/attribute";
import type { InternalQuerySort } from "../types/query-engine/common";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { X, Loader2 } from "lucide-react";
import { SortButton } from "./table/SortButton";
import { AttributeTableCell } from "./table/TableCell";
import { RichTextStyles } from "./table/RichTextStyles";

interface Props {
  listRef: RefObject<HTMLDivElement | null>;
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

  if (error) {
    return (
      <div className="border rounded-lg p-6 bg-destructive/10 border-destructive/20">
        <div className="text-destructive font-medium">Error loading products</div>
        <div className="text-sm text-muted-foreground mt-1">{error}</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="border rounded-lg p-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
        <div className="text-muted-foreground">Loading products...</div>
      </div>
    );
  }

  return (
    <>
      <RichTextStyles />
      <div 
        ref={listRef} 
        className="table-container border rounded-lg overflow-y-scroll overflow-x-auto"
        style={{ maxHeight: "70vh" }}
      >
      <Table className="table-fixed w-full">
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">#</TableHead>
            <TableHead className="w-32">
              <div className="flex items-center">
                SKU
                <SortButton field="skuId" sort={sort} onChangeSort={onChangeSort} />
              </div>
            </TableHead>
            <TableHead className="w-28">
              <div className="flex items-center">
                Created
                <SortButton field="createdAt" sort={sort} onChangeSort={onChangeSort} />
              </div>
            </TableHead>
            <TableHead className="w-28">
              <div className="flex items-center">
                Updated
                <SortButton field="updatedAt" sort={sort} onChangeSort={onChangeSort} />
              </div>
            </TableHead>
            {columns.map((c) => (
              <TableHead key={c} className="w-40">
                <div className="flex items-center justify-between group">
                  <div className="flex items-center min-w-0 flex-1">
                    <span 
                      className="capitalize truncate" 
                      title={keyToName[c] ?? c}
                    >
                      {keyToName[c] ?? c}
                    </span>
                    <SortButton field={`attributes.${c}`} sort={sort} onChangeSort={onChangeSort} />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                    aria-label={`Remove column ${keyToName[c] ?? c}`}
                    onClick={() => onRemoveColumn(c)}
                    title="Remove column"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((p, idx) => (
            <TableRow key={p.id}>
              <TableCell className="font-mono text-sm text-muted-foreground w-12">
                {offset + idx + 1}
              </TableCell>
              <TableCell className="w-32">
                <Badge variant="outline" className="font-mono truncate">
                  {p.skuId}
                </Badge>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground w-28">
                <span title={new Date(p.createdAt).toLocaleString()}>
                  {new Date(p.createdAt).toLocaleDateString()}
                </span>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground w-28">
                <span title={new Date(p.updatedAt).toLocaleString()}>
                  {new Date(p.updatedAt).toLocaleDateString()}
                </span>
              </TableCell>
              {columns.map((c) => {
                const attr = p.attributes.find((a) => a.key === c);
                const val = attr?.value as unknown;
                const fieldType = keyToType[c];
                
                return (
                  <AttributeTableCell
                    key={c}
                    value={val}
                    fieldType={fieldType}
                    cellKey={c}
                  />
                );
              })}
            </TableRow>
          ))}
          {!products.length && (
            <TableRow>
              <TableCell 
                colSpan={4 + columns.length} 
                className="text-center py-12 text-muted-foreground"
              >
                <div className="text-lg mb-2">No products found</div>
                <div className="text-sm">Try adjusting your filters or search criteria</div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
    </>
  );
}
