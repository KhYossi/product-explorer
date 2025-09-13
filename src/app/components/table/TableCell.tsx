import React from 'react';
import { AttributeFieldType } from "../../enums/attribute";
import { 
  RichTextCell, 
  UrlCell, 
  PriceCell, 
  NumberCell, 
  DateCell, 
  MultiSelectCell, 
  DefaultCell 
} from './cells';

interface Props {
  value: unknown;
  fieldType?: AttributeFieldType;
  cellKey: string;
}

export const AttributeTableCell: React.FC<Props> = ({ value, fieldType, cellKey }) => {
  switch (fieldType) {
    case AttributeFieldType.RICH_TEXT:
      if (typeof value === "string") {
        return <RichTextCell value={value} cellKey={cellKey} />;
      }
      return <DefaultCell value={value} cellKey={cellKey} fieldType={fieldType} />;

    case AttributeFieldType.URL:
      if (typeof value === "string" && value) {
        return <UrlCell value={value} cellKey={cellKey} />;
      }
      return <DefaultCell value={value} cellKey={cellKey} fieldType={fieldType} />;

    case AttributeFieldType.PRICE:
      return <PriceCell value={value} cellKey={cellKey} />;

    case AttributeFieldType.NUMBER:
      return <NumberCell value={value} cellKey={cellKey} />;

    case AttributeFieldType.DATE:
    case AttributeFieldType.DATETIME:
      return <DateCell value={value} cellKey={cellKey} fieldType={fieldType} />;

    case AttributeFieldType.MULTI_SELECT:
      if (Array.isArray(value)) {
        return <MultiSelectCell value={value} cellKey={cellKey} />;
      }
      return <DefaultCell value={value} cellKey={cellKey} fieldType={fieldType} />;

    default:
      return <DefaultCell value={value} cellKey={cellKey} fieldType={fieldType} />;
  }
};