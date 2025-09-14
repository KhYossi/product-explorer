/**
 * Attribute Display Utilities
 *
 * Provides hooks and utilities for converting attribute keys to display names
 * and field types, leveraging the existing attribute store for consistency.
 */

import { useMemo } from 'react';

import { AttributeFieldType } from '../enums/attribute';
import { useAttributeMap } from '../providers/AttributeStateProvider';

/**
 * Hook that provides column display utilities
 * Replaces the need for keyToName and keyToType computed values
 */
export const useColumnDisplay = (columns: string[]) => {
  const attributeMap = useAttributeMap();

  const columnDisplayInfo = useMemo(() => {
    const keyToName: Record<string, string> = {};
    const keyToType: Record<string, AttributeFieldType> = {};

    for (const key of columns) {
      const attribute = attributeMap[key];

      // Generate display name: use attribute name or fallback to raw key
      keyToName[key] = attribute?.name || key;

      // Get field type: use attribute type or default to TEXT
      keyToType[key] = attribute?.type || AttributeFieldType.TEXT;
    }

    return { keyToName, keyToType };
  }, [attributeMap, columns]);

  return columnDisplayInfo;
};

/**
 * Utility function to get display name for a single attribute key
 */
export const getAttributeDisplayName = (
  key: string,
  attributeMap: Record<string, { name: string }>
): string => {
  return attributeMap[key]?.name || key;
};

/**
 * Utility function to get field type for a single attribute key
 */
export const getAttributeFieldType = (
  key: string,
  attributeMap: Record<string, { type: AttributeFieldType }>
): AttributeFieldType => {
  return attributeMap[key]?.type || AttributeFieldType.TEXT;
};

/**
 * Hook that provides a single attribute's display info
 */
export const useAttributeDisplayInfo = (key: string) => {
  const attributeMap = useAttributeMap();

  return useMemo(
    () => ({
      name: getAttributeDisplayName(key, attributeMap),
      type: getAttributeFieldType(key, attributeMap),
    }),
    [key, attributeMap]
  );
};
