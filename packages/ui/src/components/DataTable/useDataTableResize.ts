import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { SetControllableState } from '../../hooks/useControllableState';
import type { DataTableColumn, DataTableColumnWidths } from './DataTable.types';
import { clampColumnWidth, parsePixelWidth, resolveColumnWidthBounds } from './dataTableUtils';

export function useDataTableResize({
  resolvedColumnWidths,
  setColumnWidthsState,
  effectiveMinColumnWidth,
  maxColumnWidth,
}: {
  resolvedColumnWidths: DataTableColumnWidths;
  setColumnWidthsState: SetControllableState<DataTableColumnWidths>;
  effectiveMinColumnWidth: number;
  maxColumnWidth: number | undefined;
}) {
  const [resizingColumnId, setResizingColumnId] = useState<string | null>(null);
  const headerCellRefs = useRef<Map<string, HTMLTableCellElement>>(new Map());
  const activeResizeCleanupRef = useRef<(() => void) | null>(null);
  const resolvedColumnWidthsRef = useRef<DataTableColumnWidths>(resolvedColumnWidths);

  useEffect(() => {
    resolvedColumnWidthsRef.current = resolvedColumnWidths;
  }, [resolvedColumnWidths]);

  useEffect(() => {
    return () => {
      activeResizeCleanupRef.current?.();
      activeResizeCleanupRef.current = null;
    };
  }, []);

  const handleResizeReset = useCallback(
    (colKey: string) => {
      setColumnWidthsState((prev = {}) => {
        if (!(colKey in prev)) {
          return prev;
        }
        const rest = { ...prev };
        delete rest[colKey];
        return rest;
      });
    },
    [setColumnWidthsState]
  );

  const handleResizePointerDown = useCallback(
    (
      colKey: string,
      column: DataTableColumn<unknown>,
      event: ReactPointerEvent<HTMLDivElement>
    ) => {
      if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      activeResizeCleanupRef.current?.();

      const bounds = resolveColumnWidthBounds(column, effectiveMinColumnWidth, maxColumnWidth);
      const headerEl = headerCellRefs.current.get(colKey);
      const measuredWidth = headerEl ? headerEl.getBoundingClientRect().width : 0;
      const existingWidth = resolvedColumnWidthsRef.current[colKey];
      const fallbackWidth = parsePixelWidth(column.width) ?? Math.max(bounds.minWidth, 120);
      const startWidth =
        existingWidth ?? (measuredWidth > 0 ? Math.round(measuredWidth) : fallbackWidth);
      const startX = event.clientX;

      const handlePointerMove = (moveEvent: globalThis.PointerEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const nextWidth = clampColumnWidth(
          Math.round(startWidth + deltaX),
          bounds.minWidth,
          bounds.maxWidth
        );
        setColumnWidthsState((prev = {}) => {
          if (prev[colKey] === nextWidth) {
            return prev;
          }
          return {
            ...prev,
            [colKey]: nextWidth,
          };
        });
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', cleanup);
        window.removeEventListener('pointercancel', cleanup);
        if (activeResizeCleanupRef.current === cleanup) {
          activeResizeCleanupRef.current = null;
        }
        setResizingColumnId(null);
      };

      activeResizeCleanupRef.current = cleanup;
      setResizingColumnId(colKey);
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', cleanup);
      window.addEventListener('pointercancel', cleanup);
    },
    [effectiveMinColumnWidth, maxColumnWidth, setColumnWidthsState]
  );

  const handleResizeKeyDown = useCallback(
    (colKey: string, column: DataTableColumn<unknown>, event: KeyboardEvent<HTMLDivElement>) => {
      if (
        event.key !== 'ArrowLeft' &&
        event.key !== 'ArrowRight' &&
        event.key !== 'Home' &&
        event.key !== 'End' &&
        event.key !== 'Backspace' &&
        event.key !== 'Delete'
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (event.key === 'Backspace' || event.key === 'Delete') {
        handleResizeReset(colKey);
        return;
      }

      const bounds = resolveColumnWidthBounds(column, effectiveMinColumnWidth, maxColumnWidth);
      const headerEl = headerCellRefs.current.get(colKey);
      const measuredWidth = headerEl ? headerEl.getBoundingClientRect().width : 0;
      const currentWidth =
        resolvedColumnWidthsRef.current[colKey] ??
        (measuredWidth > 0
          ? Math.round(measuredWidth)
          : (parsePixelWidth(column.width) ?? Math.max(bounds.minWidth, 120)));

      let targetWidth = currentWidth;
      const step = event.shiftKey ? 32 : 16;

      if (event.key === 'ArrowLeft') {
        targetWidth = clampColumnWidth(currentWidth - step, bounds.minWidth, bounds.maxWidth);
      } else if (event.key === 'ArrowRight') {
        targetWidth = clampColumnWidth(currentWidth + step, bounds.minWidth, bounds.maxWidth);
      } else if (event.key === 'Home') {
        targetWidth = bounds.minWidth;
      } else if (event.key === 'End' && bounds.maxWidth !== undefined) {
        targetWidth = bounds.maxWidth;
      }

      setColumnWidthsState((prev = {}) => {
        if (prev[colKey] === targetWidth) {
          return prev;
        }
        return {
          ...prev,
          [colKey]: targetWidth,
        };
      });
    },
    [effectiveMinColumnWidth, handleResizeReset, maxColumnWidth, setColumnWidthsState]
  );

  return {
    resizingColumnId,
    headerCellRefs,
    handleResizeReset,
    handleResizePointerDown,
    handleResizeKeyDown,
  };
}
