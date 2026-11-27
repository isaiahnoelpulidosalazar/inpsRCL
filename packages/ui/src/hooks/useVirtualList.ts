import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';

export type VirtualListAlignment = 'auto' | 'start' | 'center' | 'end';

export interface ScrollToIndexOptions {
  /** Vertical alignment of the target item within the viewport. Defaults to `'auto'`. */
  align?: VirtualListAlignment;
  /** Scroll behavior passed to `element.scrollTo`. Defaults to `'auto'`. */
  behavior?: ScrollBehavior;
}

export interface VirtualItem {
  /** Zero-based index of the item in the list. */
  index: number;
  /** Offset in pixels from the top of the virtualized list. */
  start: number;
  /** Height/size of the item in pixels. */
  size: number;
  /** Bottom offset in pixels (`start + size`). */
  end: number;
}

export interface VirtualListRange {
  /** First visible item index without overscan (`0` when empty). */
  startIndex: number;
  /** Last visible item index without overscan (`-1` when empty). */
  endIndex: number;
  /** First rendered item index including overscan (`0` when empty). */
  overscanStartIndex: number;
  /** Last rendered item index including overscan (`-1` when empty). */
  overscanEndIndex: number;
}

export interface UseVirtualListOptions<TElement extends HTMLElement = HTMLElement> {
  /** Total number of items in the list. */
  itemCount: number;
  /** Fixed pixel height or a function returning the height for a given item index. */
  itemSize: number | ((index: number) => number);
  /** Extra items rendered before `startIndex` and after `endIndex`. Defaults to `3`. */
  overscan?: number;
  /** Explicit/fallback viewport height in pixels (used for SSR or before DOM measurement). */
  containerHeight?: number;
  /** Initial scroll offset in pixels. Defaults to `0`. */
  initialScrollOffset?: number;
  /** Optional ref to the scrollable container element for automatic scroll and resize tracking. */
  containerRef?: RefObject<TElement | null>;
}

export type VirtualListScrollHandler = (event: { currentTarget: { scrollTop: number } }) => void;

export interface UseVirtualListReturn {
  /** Slice of virtual items (from `overscanStartIndex` to `overscanEndIndex`) to render. */
  virtualItems: VirtualItem[];
  /** Total height of all items in pixels. */
  totalHeight: number;
  /** First visible item index (excluding overscan). */
  startIndex: number;
  /** Last visible item index (excluding overscan). */
  endIndex: number;
  /** First rendered item index (including overscan). */
  overscanStartIndex: number;
  /** Last rendered item index (including overscan). */
  overscanEndIndex: number;
  /** Top pixel offset of the first rendered virtual item (`0` when empty). */
  offsetTop: number;
  /** Current scroll offset in pixels. */
  scrollOffset: number;
  /** Resolved viewport height in pixels. */
  viewportHeight: number;
  /** Returns the pixel start offset for an item index (`0..itemCount`). */
  getItemOffset: (index: number) => number;
  /** Returns the pixel size for an item index (`0..itemCount - 1`). */
  getItemSize: (index: number) => number;
  /** Scroll event handler for controlled/manual scroll containers without `containerRef`. */
  onScroll: VirtualListScrollHandler;
  /** Programmatically scroll to a pixel offset. */
  scrollToOffset: (offset: number, behavior?: ScrollBehavior) => void;
  /** Programmatically scroll to an item index. */
  scrollToIndex: (index: number, options?: ScrollToIndexOptions) => void;
}

export interface ComputeVirtualListLayoutParams {
  itemCount: number;
  itemSize: number | ((index: number) => number);
  scrollOffset: number;
  viewportHeight: number;
  overscan?: number;
}

export interface VirtualListLayout extends VirtualListRange {
  virtualItems: VirtualItem[];
  totalHeight: number;
  offsetTop: number;
  getItemOffset: (index: number) => number;
  getItemSize: (index: number) => number;
}

interface ItemMetrics {
  itemCount: number;
  totalHeight: number;
  fixedSize: number | null;
  offsets: number[] | null;
  sizes: number[] | null;
  getItemOffset: (index: number) => number;
  getItemSize: (index: number) => number;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function applyElementScrollOffset(
  element: HTMLElement | null | undefined,
  offset: number,
  behavior: ScrollBehavior
): void {
  if (!element) {
    return;
  }

  if (typeof element.scrollTo === 'function') {
    element.scrollTo({ top: offset, behavior });
  }

  if (behavior === 'auto') {
    element.scrollTop = offset;
  }
}

function buildItemMetrics(
  rawItemCount: number,
  itemSize: number | ((index: number) => number)
): ItemMetrics {
  const itemCount = Number.isFinite(rawItemCount) ? Math.max(0, Math.floor(rawItemCount)) : 0;

  if (typeof itemSize === 'number') {
    const fixedSize = Number.isFinite(itemSize) ? Math.max(0, itemSize) : 0;
    const totalHeight = itemCount * fixedSize;

    const getItemOffset = (index: number): number => {
      if (itemCount === 0 || !Number.isFinite(index)) {
        return 0;
      }
      const clamped = Math.max(0, Math.min(itemCount, Math.floor(index)));
      return clamped * fixedSize;
    };

    const getItemSize = (index: number): number => {
      if (itemCount === 0 || !Number.isFinite(index)) {
        return 0;
      }
      const floored = Math.floor(index);
      return floored >= 0 && floored < itemCount ? fixedSize : 0;
    };

    return {
      itemCount,
      totalHeight,
      fixedSize,
      offsets: null,
      sizes: null,
      getItemOffset,
      getItemSize,
    };
  }

  const offsets = new Array<number>(itemCount);
  const sizes = new Array<number>(itemCount);
  let runningOffset = 0;

  for (let i = 0; i < itemCount; i += 1) {
    offsets[i] = runningOffset;
    const rawSize = itemSize(i);
    const safeSize = Number.isFinite(rawSize) ? Math.max(0, rawSize) : 0;
    sizes[i] = safeSize;
    runningOffset += safeSize;
  }

  const totalHeight = runningOffset;

  const getItemOffset = (index: number): number => {
    if (itemCount === 0 || !Number.isFinite(index)) {
      return 0;
    }
    const floored = Math.floor(index);
    if (floored <= 0) {
      return 0;
    }
    if (floored >= itemCount) {
      return totalHeight;
    }
    return offsets[floored] ?? 0;
  };

  const getItemSize = (index: number): number => {
    if (itemCount === 0 || !Number.isFinite(index)) {
      return 0;
    }
    const floored = Math.floor(index);
    if (floored < 0 || floored >= itemCount) {
      return 0;
    }
    return sizes[floored] ?? 0;
  };

  return {
    itemCount,
    totalHeight,
    fixedSize: null,
    offsets,
    sizes,
    getItemOffset,
    getItemSize,
  };
}

function computeRangeFromMetrics(
  metrics: ItemMetrics,
  rawScrollOffset: number,
  rawViewportHeight: number,
  rawOverscan: number
): VirtualListLayout {
  const { itemCount, totalHeight, fixedSize, offsets, sizes, getItemOffset, getItemSize } = metrics;
  const viewportHeight = Number.isFinite(rawViewportHeight) ? Math.max(0, rawViewportHeight) : 0;
  const overscan = Number.isFinite(rawOverscan) ? Math.max(0, Math.floor(rawOverscan)) : 3;

  if (itemCount === 0 || viewportHeight <= 0 || totalHeight <= 0) {
    return {
      virtualItems: [],
      totalHeight,
      startIndex: 0,
      endIndex: -1,
      overscanStartIndex: 0,
      overscanEndIndex: -1,
      offsetTop: 0,
      getItemOffset,
      getItemSize,
    };
  }

  const scrollOffset = Number.isFinite(rawScrollOffset)
    ? Math.max(0, Math.min(rawScrollOffset, Math.max(0, totalHeight - 0.001)))
    : 0;

  let startIndex = 0;
  let endIndex = -1;

  if (fixedSize !== null && fixedSize > 0) {
    startIndex = Math.min(itemCount - 1, Math.floor(scrollOffset / fixedSize));
    endIndex = Math.min(
      itemCount - 1,
      Math.max(startIndex, Math.ceil((scrollOffset + viewportHeight) / fixedSize) - 1)
    );
  } else if (offsets && sizes) {
    let low = 0;
    let high = itemCount - 1;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if ((offsets[mid] ?? 0) + (sizes[mid] ?? 0) > scrollOffset) {
        high = mid;
      } else {
        low = mid + 1;
      }
    }
    startIndex = low;

    const viewportEnd = scrollOffset + viewportHeight;
    let eLow = startIndex;
    let eHigh = itemCount - 1;
    while (eLow < eHigh) {
      const mid = Math.ceil((eLow + eHigh) / 2);
      if ((offsets[mid] ?? 0) < viewportEnd) {
        eLow = mid;
      } else {
        eHigh = mid - 1;
      }
    }
    endIndex = eLow;
  }

  const overscanStartIndex = Math.max(0, startIndex - overscan);
  const overscanEndIndex = Math.min(itemCount - 1, endIndex + overscan);

  const virtualItems: VirtualItem[] = [];
  for (let i = overscanStartIndex; i <= overscanEndIndex; i += 1) {
    const start = getItemOffset(i);
    const size = getItemSize(i);
    virtualItems.push({
      index: i,
      start,
      size,
      end: start + size,
    });
  }

  const offsetTop = virtualItems.length > 0 ? (virtualItems[0]?.start ?? 0) : 0;

  return {
    virtualItems,
    totalHeight,
    startIndex,
    endIndex,
    overscanStartIndex,
    overscanEndIndex,
    offsetTop,
    getItemOffset,
    getItemSize,
  };
}

export function computeVirtualListLayout({
  itemCount,
  itemSize,
  scrollOffset,
  viewportHeight,
  overscan = 3,
}: ComputeVirtualListLayoutParams): VirtualListLayout {
  const metrics = buildItemMetrics(itemCount, itemSize);
  return computeRangeFromMetrics(metrics, scrollOffset, viewportHeight, overscan);
}

export function useVirtualList<TElement extends HTMLElement = HTMLElement>(
  options: UseVirtualListOptions<TElement>
): UseVirtualListReturn {
  const {
    itemCount,
    itemSize,
    overscan = 3,
    containerHeight,
    initialScrollOffset = 0,
    containerRef,
  } = options;

  const [scrollOffset, setScrollOffset] = useState<number>(() =>
    Number.isFinite(initialScrollOffset) ? Math.max(0, initialScrollOffset) : 0
  );
  const [measuredHeight, setMeasuredHeight] = useState<number | null>(null);

  const resolvedViewportHeight =
    measuredHeight !== null && measuredHeight > 0
      ? measuredHeight
      : Number.isFinite(containerHeight) && (containerHeight ?? 0) > 0
        ? (containerHeight as number)
        : 0;

  const scrollOffsetRef = useRef(scrollOffset);
  useIsomorphicLayoutEffect(() => {
    scrollOffsetRef.current = scrollOffset;
  }, [scrollOffset]);

  useIsomorphicLayoutEffect(() => {
    const element = containerRef?.current;
    if (!element) {
      return undefined;
    }

    let cancelled = false;

    const syncDimensions = () => {
      if (cancelled) {
        return;
      }
      const nextHeight = element.clientHeight;
      if (nextHeight > 0) {
        setMeasuredHeight((prev) => (prev === nextHeight ? prev : nextHeight));
      }
    };

    const handleScroll = () => {
      const nextOffset = Math.max(0, element.scrollTop);
      setScrollOffset((prev) => (prev === nextOffset ? prev : nextOffset));
    };

    queueMicrotask(syncDimensions);
    element.addEventListener('scroll', handleScroll, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => {
        syncDimensions();
      });
      observer.observe(element);
    }

    const view = element.ownerDocument.defaultView;
    view?.addEventListener('resize', syncDimensions);

    return () => {
      cancelled = true;
      element.removeEventListener('scroll', handleScroll);
      observer?.disconnect();
      view?.removeEventListener('resize', syncDimensions);
    };
  }, [containerRef]);

  const metrics = useMemo(() => buildItemMetrics(itemCount, itemSize), [itemCount, itemSize]);

  const layout = useMemo(
    () => computeRangeFromMetrics(metrics, scrollOffset, resolvedViewportHeight, overscan),
    [metrics, scrollOffset, resolvedViewportHeight, overscan]
  );

  const onScroll = useCallback<VirtualListScrollHandler>((event) => {
    const nextOffset = Math.max(0, event.currentTarget.scrollTop);
    setScrollOffset((prev) => (prev === nextOffset ? prev : nextOffset));
  }, []);

  const scrollToOffset = useCallback(
    (offset: number, behavior: ScrollBehavior = 'auto') => {
      const safeOffset = Number.isFinite(offset) ? offset : 0;
      const maxOffset = Math.max(0, metrics.totalHeight - resolvedViewportHeight);
      const clampedOffset = Math.max(0, Math.min(safeOffset, maxOffset));

      setScrollOffset(clampedOffset);
      applyElementScrollOffset(containerRef?.current, clampedOffset, behavior);
    },
    [containerRef, metrics.totalHeight, resolvedViewportHeight]
  );

  const scrollToIndex = useCallback(
    (index: number, scrollOptions: ScrollToIndexOptions = {}) => {
      if (metrics.itemCount === 0 || !Number.isFinite(index)) {
        return;
      }

      const { align = 'auto', behavior = 'auto' } = scrollOptions;
      const clampedIndex = Math.max(0, Math.min(metrics.itemCount - 1, Math.floor(index)));
      const itemStart = metrics.getItemOffset(clampedIndex);
      const itemSizePx = metrics.getItemSize(clampedIndex);
      const itemEnd = itemStart + itemSizePx;

      const element = containerRef?.current;
      const currentScroll = element ? element.scrollTop : scrollOffsetRef.current;

      let targetOffset = currentScroll;
      if (align === 'start') {
        targetOffset = itemStart;
      } else if (align === 'end') {
        targetOffset = itemEnd - resolvedViewportHeight;
      } else if (align === 'center') {
        targetOffset = itemStart - (resolvedViewportHeight - itemSizePx) / 2;
      } else if (itemStart < currentScroll) {
        targetOffset = itemStart;
      } else if (itemEnd > currentScroll + resolvedViewportHeight) {
        targetOffset = itemEnd - resolvedViewportHeight;
      }

      scrollToOffset(targetOffset, behavior);
    },
    [containerRef, metrics, resolvedViewportHeight, scrollToOffset]
  );

  return {
    virtualItems: layout.virtualItems,
    totalHeight: layout.totalHeight,
    startIndex: layout.startIndex,
    endIndex: layout.endIndex,
    overscanStartIndex: layout.overscanStartIndex,
    overscanEndIndex: layout.overscanEndIndex,
    offsetTop: layout.offsetTop,
    scrollOffset,
    viewportHeight: resolvedViewportHeight,
    getItemOffset: layout.getItemOffset,
    getItemSize: layout.getItemSize,
    onScroll,
    scrollToOffset,
    scrollToIndex,
  };
}
