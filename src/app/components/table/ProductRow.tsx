import React, { memo } from 'react';
import { Badge } from "@/components/ui/badge";
import { TableCell, TableRow } from "@/components/ui/table";
import { AttributeTableCell } from "./TableCell";
import type { AttributeFieldType } from "../../enums/attribute";
import type { OptimizedProduct } from "../../hooks/useOptimizedProducts";

interface ProductRowProps {
  product: OptimizedProduct;
  index: number;
  offset: number;
  columns: string[];
  keyToType: Record<string, AttributeFieldType>;
}

export const ProductRow = memo<ProductRowProps>(({
  product,
  index,
  offset,
  columns,
  keyToType
}) => (
  <TableRow>
    <TableCell className="font-mono text-sm text-muted-foreground w-12">
      {offset + index + 1}
    </TableCell>
    <TableCell className="w-32">
      <Badge variant="outline" className="font-mono truncate">
        {product.skuId}
      </Badge>
    </TableCell>
    <TableCell className="text-sm text-muted-foreground w-28">
      <span title={new Date(product.createdAt).toLocaleString()}>
        {product.createdAtFormatted}
      </span>
    </TableCell>
    <TableCell className="text-sm text-muted-foreground w-28">
      <span title={new Date(product.updatedAt).toLocaleString()}>
        {product.updatedAtFormatted}
      </span>
    </TableCell>
    {columns.map((c) => {
      const val = product.attributeMap[c];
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
));

ProductRow.displayName = 'ProductRow';