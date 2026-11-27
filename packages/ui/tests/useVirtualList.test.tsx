import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { computeVirtualListLayout, useVirtualList } from '../src/index';

describe('useVirtualList', () => {
  it('computes visible start/end indices, overscan buffer, totalHeight, and item offsets for fixed sizes', () => {
    const layout = computeVirtualListLayout({
      itemCount: 100,
      itemSize: 40,
      scrollOffset: 200,
      viewportHeight: 160,
      overscan: 2,
    });

    expect(layout.totalHeight).toBe(4000);
    expect(layout.startIndex).toBe(5);
    expect(layout.endIndex).toBe(8);
    expect(layout.overscanStartIndex).toBe(3);
    expect(layout.overscanEndIndex).toBe(10);
    expect(layout.offsetTop).toBe(120);
    expect(layout.getItemOffset(5)).toBe(200);
    expect(layout.getItemOffset(100)).toBe(4000);
    expect(layout.getItemSize(5)).toBe(40);
    expect(layout.virtualItems[0]).toEqual({ index: 3, start: 120, size: 40, end: 160 });
    expect(layout.virtualItems[layout.virtualItems.length - 1]).toEqual({
      index: 10,
      start: 400,
      size: 40,
      end: 440,
    });
  });

  it('supports variable itemSize functions with binary search and accurate cumulative offsets', () => {
    const sizes = [30, 50, 70, 40, 60, 100, 20, 80];
    const layout = computeVirtualListLayout({
      itemCount: sizes.length,
      itemSize: (index) => sizes[index] ?? 0,
      scrollOffset: 85,
      viewportHeight: 120,
      overscan: 1,
    });

    // Offsets: [0, 30, 80, 150, 190, 250, 350, 370], total = 450
    // scrollOffset = 85..205 -> visible indices 2 ([80,150)) through 4 ([190,250))
    expect(layout.totalHeight).toBe(450);
    expect(layout.startIndex).toBe(2);
    expect(layout.endIndex).toBe(4);
    expect(layout.overscanStartIndex).toBe(1);
    expect(layout.overscanEndIndex).toBe(5);
    expect(layout.getItemOffset(2)).toBe(80);
    expect(layout.getItemOffset(5)).toBe(250);
    expect(layout.getItemSize(5)).toBe(100);
    expect(layout.virtualItems.map((item) => item.index)).toEqual([1, 2, 3, 4, 5]);
  });

  it('updates rendered virtual items when scrolling via containerRef and supports scrollToIndex', () => {
    function VirtualHarness() {
      const containerRef = useRef<HTMLDivElement>(null);
      const {
        virtualItems,
        totalHeight,
        startIndex,
        endIndex,
        overscanStartIndex,
        overscanEndIndex,
        scrollToIndex,
      } = useVirtualList({
        itemCount: 50,
        itemSize: 50,
        containerHeight: 200,
        overscan: 1,
        containerRef,
      });

      return (
        <div>
          <button
            type="button"
            onClick={() => scrollToIndex(20, { align: 'start', behavior: 'auto' })}
          >
            Jump to 20
          </button>
          <div data-testid="meta">
            {`${startIndex}:${endIndex}:${overscanStartIndex}:${overscanEndIndex}:${totalHeight}`}
          </div>
          <div ref={containerRef} data-testid="scroller" style={{ height: 200, overflow: 'auto' }}>
            <div style={{ height: totalHeight, position: 'relative' }}>
              {virtualItems.map((item) => (
                <div
                  key={item.index}
                  data-testid={`row-${item.index}`}
                  style={{ position: 'absolute', top: item.start, height: item.size }}
                >
                  {`Row ${item.index}`}
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    render(<VirtualHarness />);

    expect(screen.getByTestId('meta')).toHaveTextContent('0:3:0:4:2500');
    expect(screen.getByTestId('row-0')).toBeInTheDocument();
    expect(screen.getByTestId('row-4')).toBeInTheDocument();
    expect(screen.queryByTestId('row-5')).not.toBeInTheDocument();

    const scroller = screen.getByTestId('scroller');
    const scrollToSpy = vi.fn();
    scroller.scrollTo = scrollToSpy;

    Object.defineProperty(scroller, 'scrollTop', {
      configurable: true,
      writable: true,
      value: 300,
    });
    fireEvent.scroll(scroller);

    expect(screen.getByTestId('meta')).toHaveTextContent('6:9:5:10:2500');
    expect(screen.getByTestId('row-5')).toBeInTheDocument();
    expect(screen.getByTestId('row-10')).toBeInTheDocument();
    expect(screen.queryByTestId('row-0')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Jump to 20' }));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 1000, behavior: 'auto' });
    expect(screen.getByTestId('meta')).toHaveTextContent('20:23:19:24:2500');
  });

  it('handles empty lists and zero viewport height gracefully', () => {
    const empty = computeVirtualListLayout({
      itemCount: 0,
      itemSize: 40,
      scrollOffset: 100,
      viewportHeight: 200,
    });
    expect(empty.totalHeight).toBe(0);
    expect(empty.virtualItems).toEqual([]);
    expect(empty.startIndex).toBe(0);
    expect(empty.endIndex).toBe(-1);

    const collapsed = computeVirtualListLayout({
      itemCount: 10,
      itemSize: 40,
      scrollOffset: 0,
      viewportHeight: 0,
    });
    expect(collapsed.totalHeight).toBe(400);
    expect(collapsed.virtualItems).toEqual([]);
    expect(collapsed.endIndex).toBe(-1);
  });
});
