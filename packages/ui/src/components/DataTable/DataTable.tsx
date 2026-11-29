import {
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { VisuallyHidden } from '../../primitives/VisuallyHidden';
import { cn } from '../../utils/cn';
import { Checkbox } from '../Checkbox/Checkbox';
import { Skeleton } from '../Feedback/Skeleton';
import { Pagination } from '../Navigation/Pagination';
import { computePageCount } from '../Navigation/paginationUtils';
import type {
  DataTableBulkActionContext,
  DataTableColumn,
  DataTableColumnFilters,
  DataTableColumnWidths,
  DataTableComponent,
  DataTableProps,
  DataTableRowKeyValue,
  DataTableSortDirection,
  DataTableSortState,
} from './DataTable.types';
import {
  clampColumnWidth,
  computeSelectionState,
  filterDataRows,
  isColumnFilterable,
  isColumnResizable,
  isColumnSortable,
  paginateDataRows,
  parsePixelWidth,
  resolveColumnKey,
  resolveColumnWidthBounds,
  resolveDataTableRowKey,
  resolveRawCellValue,
  sortDataRows,
  toggleRowSelectionKey,
  toggleSelectAllKeys,
  toggleSortState,
} from './dataTableUtils';

function resolveDimension(value: number | string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return typeof value === 'number' ? `${value}px` : value;
}

function formatDefaultCellValue(value: unknown, emptyCellFallback: ReactNode): ReactNode {
  if (value === null || value === undefined) {
    return emptyCellFallback;
  }
  if (isValidElement(value)) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return value;
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  return String(value);
}

function getColumnStyle<T>(
  column: DataTableColumn<T>,
  colKey: string,
  columnWidths: DataTableColumnWidths,
  defaultMinWidth: number,
  enforceMinWidth: boolean
): CSSProperties | undefined {
  const customWidth = columnWidths[colKey];
  const width = customWidth !== undefined ? `${customWidth}px` : resolveDimension(column.width);
  const minWidth =
    resolveDimension(column.minWidth) ??
    (enforceMinWidth || customWidth !== undefined ? `${defaultMinWidth}px` : undefined);
  const maxWidth = resolveDimension(column.maxWidth);

  if (width === undefined && minWidth === undefined && maxWidth === undefined) {
    return undefined;
  }

  return {
    width,
    minWidth,
    maxWidth,
  };
}

function getHeaderLabelText<T>(column: DataTableColumn<T>, fallbackId: string): string {
  if (typeof column.ariaLabel === 'string' && column.ariaLabel.length > 0) {
    return column.ariaLabel;
  }
  if (typeof column.header === 'string' || typeof column.header === 'number') {
    return String(column.header);
  }
  return fallbackId;
}

function DefaultEmptyIcon() {
  return (
    <svg
      className="insrcl-data-table__empty-icon"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4.5" width="18" height="15" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 9.5h18M9 9.5v10" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function SortIndicatorIcon({ direction }: { direction?: DataTableSortDirection }) {
  return (
    <svg
      className={cn(
        'insrcl-data-table__sort-icon',
        direction && `insrcl-data-table__sort-icon--${direction}`
      )}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5 6l3-3 3 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={direction === 'desc' ? 0.25 : 1}
      />
      <path
        d="M5 10l3 3 3-3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={direction === 'asc' ? 0.25 : 1}
      />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      className="insrcl-data-table__search-icon"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10.5 10.5L13.5 13.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const SKELETON_WIDTHS = ['72%', '56%', '84%', '64%'];

const DataTableRender = forwardRef<HTMLDivElement, DataTableProps<unknown>>(
  function DataTable(props, ref) {
    const {
      data,
      columns,
      rowKey,
      caption,
      captionSide = 'top',
      size = 'md',
      variant = 'default',
      hoverable = true,
      stickyHeader = false,
      maxHeight,
      columnResizing = false,
      columnWidths: columnWidthsProp,
      defaultColumnWidths = {},
      onColumnWidthsChange,
      minColumnWidth,
      maxColumnWidth,
      sortable = false,
      multiSort = false,
      multiSortTrigger = 'click',
      sortBy: sortByProp,
      defaultSortBy = [],
      onSortChange,
      manualSorting = false,
      searchable = false,
      searchPlaceholder = 'Search...',
      searchLabel = 'Search table',
      globalFilter: globalFilterProp,
      defaultGlobalFilter = '',
      onGlobalFilterChange,
      globalFilterFn,
      columnFiltering = false,
      columnFilters: columnFiltersProp,
      defaultColumnFilters = {},
      onColumnFiltersChange,
      manualFiltering = false,
      toolbarActions,
      selectable = false,
      selectionMode = 'multiple',
      selectAllScope = 'page',
      selectedRowKeys: selectedRowKeysProp,
      defaultSelectedRowKeys = [],
      onSelectionChange,
      isRowSelectable,
      selectOnRowClick = false,
      selectAllLabel = 'Select all rows',
      getRowSelectionLabel,
      bulkActions,
      selectionSummaryLabel,
      showClearSelection = true,
      clearSelectionLabel = 'Clear selection',
      paginated = false,
      page: pageProp,
      defaultPage = 1,
      onPageChange,
      pageSize: pageSizeProp,
      defaultPageSize = 10,
      onPageSizeChange,
      pageSizeOptions,
      totalItems: totalItemsProp,
      manualPagination = false,
      paginationProps,
      loading = false,
      loadingRows = 5,
      loadingState,
      loadingLabel = 'Loading table data...',
      emptyTitle,
      emptyDescription,
      emptyState,
      emptyCellFallback = null,
      showFooter = true,
      onRowClick,
      rowClassName,
      tableClassName,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      style,
      className,
      ...restProps
    } = props;

    const [sortByState, setSortByState] = useControllableState<ReadonlyArray<DataTableSortState>>({
      value: sortByProp,
      defaultValue: defaultSortBy,
      onChange: (next) => onSortChange?.([...next]),
    });

    const [globalFilterState, setGlobalFilterState] = useControllableState<string>({
      value: globalFilterProp,
      defaultValue: defaultGlobalFilter,
      onChange: onGlobalFilterChange,
    });

    const [columnFiltersState, setColumnFiltersState] =
      useControllableState<DataTableColumnFilters>({
        value: columnFiltersProp,
        defaultValue: defaultColumnFilters,
        onChange: onColumnFiltersChange,
      });

    const [pageState, setPageState] = useControllableState<number>({
      value: pageProp,
      defaultValue: defaultPage,
      onChange: onPageChange,
    });

    const [pageSizeState, setPageSizeState] = useControllableState<number>({
      value: pageSizeProp,
      defaultValue: defaultPageSize,
      onChange: onPageSizeChange,
    });

    const [columnWidthsState, setColumnWidthsState] = useControllableState<DataTableColumnWidths>({
      value: columnWidthsProp,
      defaultValue: defaultColumnWidths,
      onChange: onColumnWidthsChange,
    });

    const resolvedColumnWidths = useMemo(() => columnWidthsState ?? {}, [columnWidthsState]);
    const resolvedColumnWidthsRef = useRef<DataTableColumnWidths>(resolvedColumnWidths);
    useEffect(() => {
      resolvedColumnWidthsRef.current = resolvedColumnWidths;
    }, [resolvedColumnWidths]);

    const headerBaseId = useId();
    const [resizingColumnId, setResizingColumnId] = useState<string | null>(null);
    const headerCellRefs = useRef<Map<string, HTMLTableCellElement>>(new Map());
    const activeResizeCleanupRef = useRef<(() => void) | null>(null);

    useEffect(() => {
      return () => {
        activeResizeCleanupRef.current?.();
        activeResizeCleanupRef.current = null;
      };
    }, []);

    const effectiveMinColumnWidth =
      minColumnWidth !== undefined && Number.isFinite(minColumnWidth) && minColumnWidth > 0
        ? Math.max(16, Math.floor(minColumnWidth))
        : 64;
    const hasExplicitMinColumnWidth = minColumnWidth !== undefined;
    const hasCustomColumnWidths = Object.keys(resolvedColumnWidths).length > 0;

    const dataIndexMap = useMemo(() => {
      const map = new Map<unknown, number>();
      data.forEach((row, idx) => {
        if (!map.has(row)) {
          map.set(row, idx);
        }
      });
      return map;
    }, [data]);

    const getStableRowKey = useCallback(
      (row: unknown, fallbackIndex: number): DataTableRowKeyValue => {
        if (rowKey !== undefined) {
          return resolveDataTableRowKey(row, fallbackIndex, rowKey);
        }
        return dataIndexMap.get(row) ?? fallbackIndex;
      },
      [dataIndexMap, rowKey]
    );

    const rowByKeyMap = useMemo(() => {
      const map = new Map<DataTableRowKeyValue, unknown>();
      data.forEach((row, idx) => {
        map.set(getStableRowKey(row, idx), row);
      });
      return map;
    }, [data, getStableRowKey]);

    const handleSelectionStateChange = useCallback(
      (nextKeys: ReadonlyArray<DataTableRowKeyValue>) => {
        if (!onSelectionChange) {
          return;
        }
        const resolvedRows = nextKeys
          .map((key) => rowByKeyMap.get(key))
          .filter((row): row is unknown => row !== undefined);
        onSelectionChange([...nextKeys], resolvedRows);
      },
      [onSelectionChange, rowByKeyMap]
    );

    const [selectedRowKeysState, setSelectedRowKeysState] = useControllableState<
      ReadonlyArray<DataTableRowKeyValue>
    >({
      value: selectedRowKeysProp,
      defaultValue: defaultSelectedRowKeys,
      onChange: handleSelectionStateChange,
    });

    const resolvedSortBy = useMemo(() => sortByState ?? [], [sortByState]);
    const resolvedGlobalFilter = globalFilterState ?? '';
    const resolvedColumnFilters = useMemo(() => columnFiltersState ?? {}, [columnFiltersState]);
    const resolvedSelectedRowKeys = useMemo(
      () => selectedRowKeysState ?? [],
      [selectedRowKeysState]
    );
    const selectedKeySet = useMemo(
      () => new Set(resolvedSelectedRowKeys),
      [resolvedSelectedRowKeys]
    );

    const visibleColumns = useMemo(() => columns.filter((column) => !column.hidden), [columns]);

    const processedRows = useMemo(() => {
      const filtered = filterDataRows(data, visibleColumns, {
        globalFilter: resolvedGlobalFilter,
        columnFilters: resolvedColumnFilters,
        globalFilterFn,
        manualFiltering,
      });

      return sortDataRows(filtered, visibleColumns, resolvedSortBy, {
        manualSorting,
      });
    }, [
      data,
      globalFilterFn,
      manualFiltering,
      manualSorting,
      resolvedColumnFilters,
      resolvedGlobalFilter,
      resolvedSortBy,
      visibleColumns,
    ]);

    const resolvedPageSize = Math.max(1, Math.floor(pageSizeState || 10));
    const resolvedTotalItems =
      totalItemsProp !== undefined ? Math.max(0, Math.floor(totalItemsProp)) : processedRows.length;
    const resolvedTotalPages = Math.max(1, computePageCount(resolvedTotalItems, resolvedPageSize));
    const resolvedPage = Math.min(Math.max(1, Math.floor(pageState || 1)), resolvedTotalPages);

    const visibleRows = useMemo(() => {
      if (!paginated || manualPagination) {
        return processedRows;
      }
      return paginateDataRows(processedRows, resolvedPage, resolvedPageSize);
    }, [manualPagination, paginated, processedRows, resolvedPage, resolvedPageSize]);

    const handleSortToggle = useCallback(
      (columnId: string, event: MouseEvent<HTMLButtonElement>) => {
        const nextSort = toggleSortState(resolvedSortBy, columnId, {
          multiSort,
          multiSortTrigger,
          shiftKey: event.shiftKey,
        });
        setSortByState(nextSort);
      },
      [multiSort, multiSortTrigger, resolvedSortBy, setSortByState]
    );

    const handleGlobalFilterInputChange = useCallback(
      (nextValue: string) => {
        setGlobalFilterState(nextValue);
        if (paginated && !manualPagination && resolvedPage !== 1) {
          setPageState(1);
        }
      },
      [manualPagination, paginated, resolvedPage, setGlobalFilterState, setPageState]
    );

    const handleColumnFilterChange = useCallback(
      (columnId: string, nextQuery: string) => {
        setColumnFiltersState((prev = {}) => {
          if (nextQuery.length === 0) {
            if (!(columnId in prev)) {
              return prev;
            }
            const rest = { ...prev };
            delete rest[columnId];
            return rest;
          }
          return {
            ...prev,
            [columnId]: nextQuery,
          };
        });
        if (paginated && !manualPagination && resolvedPage !== 1) {
          setPageState(1);
        }
      },
      [manualPagination, paginated, resolvedPage, setColumnFiltersState, setPageState]
    );

    const selectionScopeRows = useMemo(
      () => (selectAllScope === 'all' ? processedRows : visibleRows),
      [processedRows, selectAllScope, visibleRows]
    );

    const selectableScopeKeys = useMemo(() => {
      if (!selectable) {
        return [] as DataTableRowKeyValue[];
      }
      const keys: DataTableRowKeyValue[] = [];
      selectionScopeRows.forEach((row, idx) => {
        if (!isRowSelectable || isRowSelectable(row, idx)) {
          keys.push(getStableRowKey(row, idx));
        }
      });
      return keys;
    }, [getStableRowKey, isRowSelectable, selectable, selectionScopeRows]);

    const selectionSummary = useMemo(
      () => computeSelectionState(selectableScopeKeys, resolvedSelectedRowKeys),
      [resolvedSelectedRowKeys, selectableScopeKeys]
    );

    const handleToggleRowSelection = useCallback(
      (key: DataTableRowKeyValue, checked: boolean) => {
        setSelectedRowKeysState(
          toggleRowSelectionKey(resolvedSelectedRowKeys, key, checked, selectionMode)
        );
      },
      [resolvedSelectedRowKeys, selectionMode, setSelectedRowKeysState]
    );

    const handleToggleSelectAll = useCallback(() => {
      const shouldSelectAll = !selectionSummary.allSelected;
      setSelectedRowKeysState(
        toggleSelectAllKeys(resolvedSelectedRowKeys, selectableScopeKeys, shouldSelectAll)
      );
    }, [
      resolvedSelectedRowKeys,
      selectableScopeKeys,
      selectionSummary.allSelected,
      setSelectedRowKeysState,
    ]);

    const clearSelection = useCallback(() => {
      if (resolvedSelectedRowKeys.length === 0) {
        return;
      }
      setSelectedRowKeysState([]);
    }, [resolvedSelectedRowKeys.length, setSelectedRowKeysState]);

    const resolvedSelectedRows = useMemo(
      () =>
        resolvedSelectedRowKeys
          .map((key) => rowByKeyMap.get(key))
          .filter((row): row is unknown => row !== undefined),
      [resolvedSelectedRowKeys, rowByKeyMap]
    );

    const bulkActionContext = useMemo<DataTableBulkActionContext<unknown>>(
      () => ({
        selectedRowKeys: [...resolvedSelectedRowKeys],
        selectedRows: resolvedSelectedRows,
        selectedCount: resolvedSelectedRowKeys.length,
        clearSelection,
      }),
      [clearSelection, resolvedSelectedRowKeys, resolvedSelectedRows]
    );

    const resolvedBulkActions = useMemo(() => {
      if (bulkActions === undefined || bulkActions === null || bulkActions === false) {
        return null;
      }
      return typeof bulkActions === 'function' ? bulkActions(bulkActionContext) : bulkActions;
    }, [bulkActionContext, bulkActions]);

    const showBulkActionBar =
      selectable &&
      resolvedSelectedRowKeys.length > 0 &&
      resolvedBulkActions !== null &&
      resolvedBulkActions !== undefined &&
      resolvedBulkActions !== false;

    const hasFooter = showFooter && visibleColumns.some((column) => column.footer !== undefined);

    const hasActiveFilters =
      resolvedGlobalFilter.trim().length > 0 ||
      Object.values(resolvedColumnFilters).some((val) => val.trim().length > 0);

    const hasToolbar =
      searchable ||
      (toolbarActions !== undefined && toolbarActions !== null && toolbarActions !== false);

    const colSpan = Math.max(1, visibleColumns.length + (selectable ? 1 : 0));
    const hasRows = visibleRows.length > 0;
    const isInitialLoading = loading && data.length === 0;
    const isRefreshing = loading && data.length > 0;
    const resolvedEmptyTitle =
      emptyTitle !== undefined
        ? emptyTitle
        : hasActiveFilters
          ? 'No matching results'
          : 'No data available';

    const containerStyle = useMemo<CSSProperties | undefined>(() => {
      const resolvedMaxHeight = resolveDimension(maxHeight);
      if (resolvedMaxHeight === undefined) {
        return style;
      }
      return {
        maxHeight: resolvedMaxHeight,
        ...style,
      };
    }, [maxHeight, style]);

    const triggerRowInteraction = useCallback(
      (
        row: unknown,
        rowIndex: number,
        rowKeyVal: DataTableRowKeyValue,
        isRowSelectableFlag: boolean,
        isSelected: boolean,
        event: MouseEvent<HTMLTableRowElement>
      ) => {
        if (selectable && selectOnRowClick && isRowSelectableFlag) {
          handleToggleRowSelection(rowKeyVal, !isSelected);
        }
        onRowClick?.(row, rowIndex, event);
      },
      [handleToggleRowSelection, onRowClick, selectOnRowClick, selectable]
    );

    const handleRowKeyDown = (
      row: unknown,
      rowIndex: number,
      rowKeyVal: DataTableRowKeyValue,
      isRowSelectableFlag: boolean,
      isSelected: boolean,
      event: KeyboardEvent<HTMLTableRowElement>
    ) => {
      const canInteract =
        typeof onRowClick === 'function' || (selectable && selectOnRowClick && isRowSelectableFlag);
      if (!canInteract || event.defaultPrevented) {
        return;
      }
      if (event.target !== event.currentTarget) {
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        triggerRowInteraction(
          row,
          rowIndex,
          rowKeyVal,
          isRowSelectableFlag,
          isSelected,
          event as unknown as MouseEvent<HTMLTableRowElement>
        );
      }
    };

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

    const resolvedLoadingRowCount = Math.max(1, Math.floor(loadingRows));

    return (
      <div
        ref={ref}
        data-loading={loading ? 'true' : undefined}
        data-empty={!loading && !hasRows ? 'true' : undefined}
        data-sticky-header={stickyHeader ? 'true' : undefined}
        data-resizing={resizingColumnId ? 'true' : undefined}
        style={containerStyle}
        className={cn(
          'insrcl-data-table',
          `insrcl-data-table--size-${size}`,
          `insrcl-data-table--${variant}`,
          hoverable && 'insrcl-data-table--hoverable',
          stickyHeader && 'insrcl-data-table--sticky-header',
          columnResizing && 'insrcl-data-table--resizable',
          hasCustomColumnWidths && 'insrcl-data-table--has-column-widths',
          resizingColumnId !== null && 'insrcl-data-table--resizing',
          isRefreshing && 'insrcl-data-table--refreshing',
          className
        )}
        {...restProps}
      >
        {loading ? (
          <VisuallyHidden role="status" aria-live="polite">
            {loadingLabel}
          </VisuallyHidden>
        ) : null}

        {hasToolbar ? (
          <div className="insrcl-data-table__toolbar">
            {searchable ? (
              <div className="insrcl-data-table__search">
                <SearchIcon />
                <input
                  type="search"
                  aria-label={searchLabel}
                  placeholder={searchPlaceholder}
                  value={resolvedGlobalFilter}
                  onChange={(event) => handleGlobalFilterInputChange(event.target.value)}
                  className="insrcl-data-table__search-input"
                />
                {resolvedGlobalFilter.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => handleGlobalFilterInputChange('')}
                    className="insrcl-data-table__search-clear"
                  >
                    ×
                  </button>
                ) : null}
              </div>
            ) : (
              <div />
            )}

            {toolbarActions !== undefined && toolbarActions !== null && toolbarActions !== false ? (
              <div className="insrcl-data-table__toolbar-actions">{toolbarActions}</div>
            ) : null}
          </div>
        ) : null}

        {showBulkActionBar ? (
          <div role="region" aria-label="Bulk actions" className="insrcl-data-table__bulk-bar">
            <div className="insrcl-data-table__bulk-info">
              <span className="insrcl-data-table__bulk-summary">
                {selectionSummaryLabel
                  ? selectionSummaryLabel(resolvedSelectedRowKeys.length)
                  : `${resolvedSelectedRowKeys.length} selected`}
              </span>
              {showClearSelection ? (
                <button
                  type="button"
                  onClick={clearSelection}
                  className="insrcl-data-table__bulk-clear"
                >
                  {clearSelectionLabel}
                </button>
              ) : null}
            </div>
            <div className="insrcl-data-table__bulk-actions">{resolvedBulkActions}</div>
          </div>
        ) : null}

        {isRefreshing ? (
          <div className="insrcl-data-table__loading-bar" aria-hidden="true">
            {loadingState ?? <span className="insrcl-data-table__loading-bar-fill" />}
          </div>
        ) : null}

        <table
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-busy={loading ? true : undefined}
          className={cn('insrcl-data-table__table', tableClassName)}
        >
          {caption !== undefined && caption !== null && caption !== false ? (
            <caption
              className={cn(
                'insrcl-data-table__caption',
                `insrcl-data-table__caption--${captionSide}`
              )}
            >
              {caption}
            </caption>
          ) : null}

          <thead className="insrcl-data-table__head">
            <tr className="insrcl-data-table__head-row">
              {selectable ? (
                <th
                  scope="col"
                  aria-label={selectionMode === 'single' ? 'Select' : undefined}
                  className="insrcl-data-table__th insrcl-data-table__th--selection"
                >
                  {selectionMode === 'multiple' ? (
                    <Checkbox
                      size={size}
                      aria-label={selectAllLabel}
                      checked={selectionSummary.allSelected}
                      indeterminate={selectionSummary.someSelected}
                      disabled={loading || selectableScopeKeys.length === 0}
                      onCheckedChange={() => handleToggleSelectAll()}
                      className="insrcl-data-table__selection-checkbox"
                    />
                  ) : null}
                </th>
              ) : null}

              {visibleColumns.map((column, colIndex) => {
                const colKey = resolveColumnKey(column, colIndex);
                const align = column.align ?? 'left';
                const headerContent =
                  typeof column.header === 'function' ? column.header(column) : column.header;
                const headerText = getHeaderLabelText(column, colKey);
                const canSort = isColumnSortable(column, sortable);
                const canResize = isColumnResizable(column, columnResizing);
                const bounds = resolveColumnWidthBounds(
                  column,
                  effectiveMinColumnWidth,
                  maxColumnWidth
                );
                const currentNumericWidth =
                  resolvedColumnWidths[colKey] ?? parsePixelWidth(column.width);
                const isActiveResizing = resizingColumnId === colKey;
                const headerLabelId =
                  canResize && !column.ariaLabel ? `${headerBaseId}-col-${colIndex}` : undefined;
                const sortIndex = canSort
                  ? resolvedSortBy.findIndex((item) => item.id === colKey)
                  : -1;
                const activeSort = sortIndex !== -1 ? resolvedSortBy[sortIndex] : undefined;
                const ariaSort = !canSort
                  ? undefined
                  : activeSort?.direction === 'asc'
                    ? 'ascending'
                    : activeSort?.direction === 'desc'
                      ? 'descending'
                      : 'none';

                return (
                  <th
                    key={colKey}
                    ref={(node) => {
                      if (node) {
                        headerCellRefs.current.set(colKey, node);
                      } else {
                        headerCellRefs.current.delete(colKey);
                      }
                    }}
                    scope="col"
                    aria-label={column.ariaLabel}
                    aria-labelledby={headerLabelId}
                    aria-sort={ariaSort}
                    style={getColumnStyle(
                      column,
                      colKey,
                      resolvedColumnWidths,
                      bounds.minWidth,
                      canResize || hasExplicitMinColumnWidth
                    )}
                    className={cn(
                      'insrcl-data-table__th',
                      `insrcl-data-table__cell--align-${align}`,
                      canSort && 'insrcl-data-table__th--sortable',
                      canResize && 'insrcl-data-table__th--resizable',
                      activeSort && 'insrcl-data-table__th--sorted',
                      column.headerClassName
                    )}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={(event) => handleSortToggle(colKey, event)}
                        className={cn(
                          'insrcl-data-table__sort-button',
                          `insrcl-data-table__sort-button--align-${align}`
                        )}
                      >
                        <span id={headerLabelId} className="insrcl-data-table__sort-label">
                          {headerContent}
                        </span>
                        <SortIndicatorIcon direction={activeSort?.direction} />
                        {multiSort && resolvedSortBy.length > 1 && sortIndex !== -1 ? (
                          <span className="insrcl-data-table__sort-priority" aria-hidden="true">
                            {sortIndex + 1}
                          </span>
                        ) : null}
                      </button>
                    ) : headerLabelId ? (
                      <span id={headerLabelId} className="insrcl-data-table__header-label">
                        {headerContent}
                      </span>
                    ) : (
                      headerContent
                    )}

                    {canResize ? (
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize ${headerText} column`}
                        aria-valuenow={currentNumericWidth}
                        aria-valuemin={bounds.minWidth}
                        aria-valuemax={bounds.maxWidth}
                        tabIndex={0}
                        data-resizing={isActiveResizing ? 'true' : undefined}
                        onPointerDown={(event) => handleResizePointerDown(colKey, column, event)}
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => handleResizeKeyDown(colKey, column, event)}
                        onDoubleClick={(event) => {
                          event.stopPropagation();
                          handleResizeReset(colKey);
                        }}
                        className={cn(
                          'insrcl-data-table__resize-handle',
                          isActiveResizing && 'insrcl-data-table__resize-handle--active'
                        )}
                      />
                    ) : null}
                  </th>
                );
              })}
            </tr>

            {columnFiltering ? (
              <tr className="insrcl-data-table__filter-row">
                {selectable ? (
                  <th
                    scope="col"
                    aria-hidden="true"
                    className="insrcl-data-table__filter-th insrcl-data-table__filter-th--selection"
                  />
                ) : null}

                {visibleColumns.map((column, colIndex) => {
                  const colKey = resolveColumnKey(column, colIndex);
                  const canFilter = isColumnFilterable(column);
                  const canResize = isColumnResizable(column, columnResizing);
                  const bounds = resolveColumnWidthBounds(
                    column,
                    effectiveMinColumnWidth,
                    maxColumnWidth
                  );
                  const headerText = getHeaderLabelText(column, colKey);
                  const filterValue = resolvedColumnFilters[colKey] ?? '';

                  return (
                    <th
                      key={`filter-${colKey}`}
                      scope="col"
                      style={getColumnStyle(
                        column,
                        colKey,
                        resolvedColumnWidths,
                        bounds.minWidth,
                        canResize || hasExplicitMinColumnWidth
                      )}
                      className="insrcl-data-table__filter-th"
                    >
                      {canFilter ? (
                        <input
                          type="search"
                          aria-label={`Filter ${headerText}`}
                          placeholder={column.filterPlaceholder ?? `Filter ${headerText}...`}
                          value={filterValue}
                          onChange={(event) => handleColumnFilterChange(colKey, event.target.value)}
                          className="insrcl-data-table__column-filter-input"
                        />
                      ) : null}
                    </th>
                  );
                })}
              </tr>
            ) : null}
          </thead>

          <tbody className="insrcl-data-table__body">
            {isInitialLoading ? (
              loadingState !== undefined ? (
                <tr className="insrcl-data-table__state-row">
                  <td colSpan={colSpan} className="insrcl-data-table__state-cell">
                    {loadingState}
                  </td>
                </tr>
              ) : (
                Array.from({ length: resolvedLoadingRowCount }, (_, rowIdx) => (
                  <tr
                    key={`loading-row-${rowIdx}`}
                    className="insrcl-data-table__row insrcl-data-table__row--loading"
                    aria-hidden="true"
                  >
                    {selectable ? (
                      <td className="insrcl-data-table__td insrcl-data-table__td--selection">
                        <Skeleton width="1.125rem" height="1.125rem" />
                      </td>
                    ) : null}

                    {visibleColumns.map((column, colIdx) => {
                      const colKey = resolveColumnKey(column, colIdx);
                      const canResize = isColumnResizable(column, columnResizing);
                      const bounds = resolveColumnWidthBounds(
                        column,
                        effectiveMinColumnWidth,
                        maxColumnWidth
                      );

                      return (
                        <td
                          key={`loading-cell-${rowIdx}-${colKey}`}
                          style={getColumnStyle(
                            column,
                            colKey,
                            resolvedColumnWidths,
                            bounds.minWidth,
                            canResize || hasExplicitMinColumnWidth
                          )}
                          className={cn(
                            'insrcl-data-table__td',
                            `insrcl-data-table__cell--align-${column.align ?? 'left'}`
                          )}
                        >
                          <Skeleton
                            height="0.875rem"
                            width={SKELETON_WIDTHS[(rowIdx + colIdx) % SKELETON_WIDTHS.length]}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))
              )
            ) : !hasRows ? (
              <tr className="insrcl-data-table__state-row">
                <td colSpan={colSpan} className="insrcl-data-table__state-cell">
                  {emptyState !== undefined ? (
                    emptyState
                  ) : (
                    <div className="insrcl-data-table__empty">
                      <DefaultEmptyIcon />
                      <div className="insrcl-data-table__empty-title">{resolvedEmptyTitle}</div>
                      {emptyDescription !== undefined && emptyDescription !== null ? (
                        <div className="insrcl-data-table__empty-description">
                          {emptyDescription}
                        </div>
                      ) : null}
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              visibleRows.map((row, rowIndex) => {
                const key = getStableRowKey(row, rowIndex);
                const resolvedRowClass =
                  typeof rowClassName === 'function' ? rowClassName(row, rowIndex) : rowClassName;
                const rowCanSelect = !isRowSelectable || isRowSelectable(row, rowIndex);
                const isSelected = selectable && selectedKeySet.has(key);
                const isInteractive =
                  typeof onRowClick === 'function' ||
                  (selectable && selectOnRowClick && rowCanSelect);
                const globalRowNumber =
                  paginated && !manualPagination
                    ? (resolvedPage - 1) * resolvedPageSize + rowIndex + 1
                    : rowIndex + 1;

                return (
                  <tr
                    key={key}
                    tabIndex={isInteractive ? 0 : undefined}
                    data-selected={isSelected ? 'true' : undefined}
                    onClick={
                      isInteractive
                        ? (event) =>
                            triggerRowInteraction(
                              row,
                              rowIndex,
                              key,
                              rowCanSelect,
                              isSelected,
                              event
                            )
                        : undefined
                    }
                    onKeyDown={
                      isInteractive
                        ? (event) =>
                            handleRowKeyDown(row, rowIndex, key, rowCanSelect, isSelected, event)
                        : undefined
                    }
                    className={cn(
                      'insrcl-data-table__row',
                      isInteractive && 'insrcl-data-table__row--interactive',
                      isSelected && 'insrcl-data-table__row--selected',
                      resolvedRowClass
                    )}
                  >
                    {selectable ? (
                      <td
                        className="insrcl-data-table__td insrcl-data-table__td--selection"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Checkbox
                          size={size}
                          checked={isSelected}
                          disabled={!rowCanSelect}
                          aria-label={
                            getRowSelectionLabel
                              ? getRowSelectionLabel(row, rowIndex)
                              : `Select row ${globalRowNumber}`
                          }
                          onCheckedChange={(checked) => handleToggleRowSelection(key, checked)}
                          className="insrcl-data-table__selection-checkbox"
                        />
                      </td>
                    ) : null}

                    {visibleColumns.map((column, colIndex) => {
                      const colKey = resolveColumnKey(column, colIndex);
                      const align = column.align ?? 'left';
                      const canResize = isColumnResizable(column, columnResizing);
                      const bounds = resolveColumnWidthBounds(
                        column,
                        effectiveMinColumnWidth,
                        maxColumnWidth
                      );
                      const rawValue = resolveRawCellValue(row, rowIndex, column);
                      const cellContent = column.cell
                        ? column.cell({ value: rawValue, row, rowIndex, column })
                        : formatDefaultCellValue(rawValue, emptyCellFallback);

                      const resolvedCellClass =
                        typeof column.cellClassName === 'function'
                          ? column.cellClassName(row, rowIndex)
                          : column.cellClassName;

                      return (
                        <td
                          key={colKey}
                          style={getColumnStyle(
                            column,
                            colKey,
                            resolvedColumnWidths,
                            bounds.minWidth,
                            canResize || hasExplicitMinColumnWidth
                          )}
                          className={cn(
                            'insrcl-data-table__td',
                            `insrcl-data-table__cell--align-${align}`,
                            column.truncate && 'insrcl-data-table__td--truncate',
                            resolvedCellClass
                          )}
                        >
                          {cellContent}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>

          {hasFooter ? (
            <tfoot className="insrcl-data-table__foot">
              <tr className="insrcl-data-table__foot-row">
                {selectable ? (
                  <td className="insrcl-data-table__tf insrcl-data-table__tf--selection" />
                ) : null}

                {visibleColumns.map((column, colIndex) => {
                  const colKey = resolveColumnKey(column, colIndex);
                  const align = column.align ?? 'left';
                  const canResize = isColumnResizable(column, columnResizing);
                  const bounds = resolveColumnWidthBounds(
                    column,
                    effectiveMinColumnWidth,
                    maxColumnWidth
                  );
                  const footerContent =
                    typeof column.footer === 'function' ? column.footer(column) : column.footer;

                  return (
                    <td
                      key={colKey}
                      style={getColumnStyle(
                        column,
                        colKey,
                        resolvedColumnWidths,
                        bounds.minWidth,
                        canResize || hasExplicitMinColumnWidth
                      )}
                      className={cn(
                        'insrcl-data-table__tf',
                        `insrcl-data-table__cell--align-${align}`
                      )}
                    >
                      {footerContent ?? null}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          ) : null}
        </table>

        {paginated ? (
          <div className="insrcl-data-table__pagination">
            <Pagination
              {...paginationProps}
              size={paginationProps?.size ?? size}
              page={resolvedPage}
              onPageChange={setPageState}
              pageSize={resolvedPageSize}
              onPageSizeChange={setPageSizeState}
              pageSizeOptions={pageSizeOptions}
              totalItems={resolvedTotalItems}
              disabled={isInitialLoading || paginationProps?.disabled}
            />
          </div>
        ) : null}
      </div>
    );
  }
);

export const DataTable = DataTableRender as unknown as DataTableComponent;
DataTable.displayName = 'DataTable';
