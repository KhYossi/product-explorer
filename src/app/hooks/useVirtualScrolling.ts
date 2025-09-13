import { useState, useCallback, useMemo } from 'react';

interface VirtualScrollingConfig {
  itemCount: number;
  itemHeight: number;
  containerHeight: number;
  bufferSize?: number;
  threshold?: number;
}

interface VirtualScrollingResult {
  scrollTop: number;
  startIndex: number;
  endIndex: number;
  offsetY: number;
  totalHeight: number;
  isVirtual: boolean;
  handleScroll: (e: React.UIEvent<HTMLDivElement>) => void;
  setContainerHeight: (height: number) => void;
}

/**
 * Custom hook for virtual scrolling functionality
 * Provides calculations and handlers for efficiently rendering large lists
 */
export const useVirtualScrolling = ({
  itemCount,
  itemHeight,
  containerHeight,
  bufferSize = 5,
  threshold = 50
}: VirtualScrollingConfig): VirtualScrollingResult => {
  const [scrollTop, setScrollTop] = useState(0);

  // Determine if we should use virtual scrolling
  const isVirtual = itemCount > threshold;

  // Calculate virtual scrolling parameters
  const { startIndex, endIndex, offsetY, totalHeight } = useMemo(() => {
    if (!isVirtual || containerHeight === 0) {
      return {
        startIndex: 0,
        endIndex: itemCount,
        offsetY: 0,
        totalHeight: itemCount * itemHeight
      };
    }

    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const startIdx = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferSize);
    const endIdx = Math.min(itemCount, startIdx + visibleCount + 2 * bufferSize);

    return {
      startIndex: startIdx,
      endIndex: endIdx,
      offsetY: startIdx * itemHeight,
      totalHeight: itemCount * itemHeight
    };
  }, [itemCount, itemHeight, containerHeight, scrollTop, bufferSize, isVirtual]);

  // Handle scroll events
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    if (isVirtual) {
      setScrollTop(e.currentTarget.scrollTop);
    }
  }, [isVirtual]);

  // Container height setter
  const setContainerHeight = useCallback((height: number) => {
    // This would typically be handled by the parent component
    // but included here for API completeness
  }, []);

  return {
    scrollTop,
    startIndex,
    endIndex,
    offsetY,
    totalHeight,
    isVirtual,
    handleScroll,
    setContainerHeight
  };
};