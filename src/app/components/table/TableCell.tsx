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
  // Handle RICH_TEXT with HTML rendering
  if (fieldType === AttributeFieldType.RICH_TEXT && typeof value === "string") {
    return <RichTextCell value={value} cellKey={cellKey} />;
  }
  
  // Handle URL fields with clickable links
  if (fieldType === AttributeFieldType.URL && typeof value === "string" && value) {
    return <UrlCell value={value} cellKey={cellKey} />;
  }
  
  // Handle PRICE fields with currency formatting and icon
  if (fieldType === AttributeFieldType.PRICE) {
    return <PriceCell value={value} cellKey={cellKey} />;
  }
  
  // Handle NUMBER fields with icon
  if (fieldType === AttributeFieldType.NUMBER) {
    return <NumberCell value={value} cellKey={cellKey} />;
  }
  
  // Handle DATE and DATETIME fields with icon
  if (fieldType === AttributeFieldType.DATE || fieldType === AttributeFieldType.DATETIME) {
    return <DateCell value={value} cellKey={cellKey} fieldType={fieldType} />;
  }
  
  // Handle MULTI_SELECT fields with badges
  if (fieldType === AttributeFieldType.MULTI_SELECT && Array.isArray(value)) {
    return <MultiSelectCell value={value} cellKey={cellKey} />;
  }
  
  // Default formatting for other types
  return <DefaultCell value={value} cellKey={cellKey} fieldType={fieldType} />;
};