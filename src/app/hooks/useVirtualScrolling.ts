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
  threshold = 50,
}: VirtualScrollingConfig): VirtualScrollingResult => {
  const [scrollTop, setScrollTop] = useState(0);

  // Determine if we should use virtual scrolling
  const isVirtual = itemCount > threshold && containerHeight > 0;

  // Calculate virtual scrolling parameters
  const { startIndex, endIndex, offsetY, totalHeight } = useMemo(() => {
    const totalHeight = itemCount * itemHeight;

    if (!isVirtual || containerHeight === 0 || itemCount === 0) {
      return {
        startIndex: 0,
        endIndex: itemCount,
        offsetY: 0,
        totalHeight,
      };
    }

    const visibleCount = Math.ceil(containerHeight / itemHeight);
    const maxScrollableHeight = Math.max(0, totalHeight - containerHeight);

    // Conservative approach: use a larger buffer and ensure last items are always accessible
    const largeBuffer = Math.max(bufferSize, 10); // At least 10 items buffer

    // Basic calculation
    let startIdx = Math.max(0, Math.floor(scrollTop / itemHeight) - largeBuffer);
    let endIdx = Math.min(itemCount, startIdx + visibleCount + 2 * largeBuffer);

    // When scrolled near the bottom, force showing the last items
    const scrolledToBottom = scrollTop >= maxScrollableHeight * 0.85; // 85% threshold
    if (scrolledToBottom) {
      endIdx = itemCount;
      startIdx = Math.max(0, itemCount - visibleCount - largeBuffer);
    }

    return {
      startIndex: startIdx,
      endIndex: endIdx,
      offsetY: startIdx * itemHeight,
      totalHeight,
    };
  }, [itemCount, itemHeight, containerHeight, scrollTop, bufferSize, isVirtual]);

  // Handle scroll events
  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (isVirtual) {
        setScrollTop(e.currentTarget.scrollTop);
      }
    },
    [isVirtual]
  );

  return {
    scrollTop,
    startIndex,
    endIndex,
    offsetY,
    totalHeight,
    isVirtual,
    handleScroll,
  };
};
