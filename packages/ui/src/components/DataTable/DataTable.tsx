import {
  forwardRef,
  isValidElement,
  useCallback,
  useMemo,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { VisuallyHidden } from '../../primitives/VisuallyHidden';
import { cn } from '../../utils/cn';
import { Skeleton } from '../Feedback/Skeleton';
import type {
  DataTableColumn,
  DataTableColumnFilters,
  DataTableComponent,
  DataTableProps,
  DataTableRowKey,
  DataTableSortDirection,
  DataTableSortState,
} from './DataTable.types';
import {
  filterDataRows,
  isColumnFilterable,
  isColumnSortable,
  resolveColumnKey,
  resolveRawCellValue,
  sortDataRows,
  toggleSortState,
} from './dataTableUtils';

function resolveDimension(value: number | string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return typeof value === 'number' ? `${value}px` : value;
}

function resolveRowKey<T>(
  row: T,
  rowIndex: number,
  rowKey: DataTableRowKey<T> | undefined
): string | number {
  if (typeof rowKey === 'function') {
    return rowKey(row, rowIndex);
  }
  if (rowKey !== undefined && row !== null && typeof row === 'object') {
    const candidate = row[rowKey];
    if (typeof candidate === 'string' || typeof candidate === 'number') {
      return candidate;
    }
  }
  return rowIndex;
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

function getColumnStyle<T>(column: DataTableColumn<T>): CSSProperties | undefined {
  const width = resolveDimension(column.width);
  const minWidth = resolveDimension(column.minWidth);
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

    const resolvedSortBy = useMemo(() => sortByState ?? [], [sortByState]);
    const resolvedGlobalFilter = globalFilterState ?? '';
    const resolvedColumnFilters = useMemo(() => columnFiltersState ?? {}, [columnFiltersState]);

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
      },
      [setColumnFiltersState]
    );

    const hasFooter = showFooter && visibleColumns.some((column) => column.footer !== undefined);

    const hasActiveFilters =
      resolvedGlobalFilter.trim().length > 0 ||
      Object.values(resolvedColumnFilters).some((val) => val.trim().length > 0);

    const hasToolbar =
      searchable ||
      (toolbarActions !== undefined && toolbarActions !== null && toolbarActions !== false);

    const colSpan = Math.max(1, visibleColumns.length);
    const hasRows = processedRows.length > 0;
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

    const handleRowKeyDown = (
      row: unknown,
      rowIndex: number,
      event: KeyboardEvent<HTMLTableRowElement>
    ) => {
      if (!onRowClick || event.defaultPrevented) {
        return;
      }
      if (event.target !== event.currentTarget) {
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onRowClick(row, rowIndex, event as unknown as MouseEvent<HTMLTableRowElement>);
      }
    };

    const resolvedLoadingRowCount = Math.max(1, Math.floor(loadingRows));

    return (
      <div
        ref={ref}
        data-loading={loading ? 'true' : undefined}
        data-empty={!loading && !hasRows ? 'true' : undefined}
        style={containerStyle}
        className={cn(
          'insrcl-data-table',
          `insrcl-data-table--size-${size}`,
          `insrcl-data-table--${variant}`,
          hoverable && 'insrcl-data-table--hoverable',
          stickyHeader && 'insrcl-data-table--sticky-header',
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
                  onChange={(event) => setGlobalFilterState(event.target.value)}
                  className="insrcl-data-table__search-input"
                />
                {resolvedGlobalFilter.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setGlobalFilterState('')}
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
              {visibleColumns.map((column, colIndex) => {
                const colKey = resolveColumnKey(column, colIndex);
                const align = column.align ?? 'left';
                const headerContent =
                  typeof column.header === 'function' ? column.header(column) : column.header;
                const canSort = isColumnSortable(column, sortable);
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
                    scope="col"
                    aria-label={column.ariaLabel}
                    aria-sort={ariaSort}
                    style={getColumnStyle(column)}
                    className={cn(
                      'insrcl-data-table__th',
                      `insrcl-data-table__cell--align-${align}`,
                      canSort && 'insrcl-data-table__th--sortable',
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
                        <span className="insrcl-data-table__sort-label">{headerContent}</span>
                        <SortIndicatorIcon direction={activeSort?.direction} />
                        {multiSort && resolvedSortBy.length > 1 && sortIndex !== -1 ? (
                          <span className="insrcl-data-table__sort-priority" aria-hidden="true">
                            {sortIndex + 1}
                          </span>
                        ) : null}
                      </button>
                    ) : (
                      headerContent
                    )}
                  </th>
                );
              })}
            </tr>

            {columnFiltering ? (
              <tr className="insrcl-data-table__filter-row">
                {visibleColumns.map((column, colIndex) => {
                  const colKey = resolveColumnKey(column, colIndex);
                  const canFilter = isColumnFilterable(column);
                  const headerText = getHeaderLabelText(column, colKey);
                  const filterValue = resolvedColumnFilters[colKey] ?? '';

                  return (
                    <th
                      key={`filter-${colKey}`}
                      scope="col"
                      style={getColumnStyle(column)}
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
                    {visibleColumns.map((column, colIdx) => (
                      <td
                        key={`loading-cell-${rowIdx}-${resolveColumnKey(column, colIdx)}`}
                        style={getColumnStyle(column)}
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
                    ))}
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
              processedRows.map((row, rowIndex) => {
                const key = resolveRowKey(row, rowIndex, rowKey);
                const resolvedRowClass =
                  typeof rowClassName === 'function' ? rowClassName(row, rowIndex) : rowClassName;
                const isInteractive = typeof onRowClick === 'function';

                return (
                  <tr
                    key={key}
                    tabIndex={isInteractive ? 0 : undefined}
                    onClick={
                      isInteractive ? (event) => onRowClick(row, rowIndex, event) : undefined
                    }
                    onKeyDown={
                      isInteractive ? (event) => handleRowKeyDown(row, rowIndex, event) : undefined
                    }
                    className={cn(
                      'insrcl-data-table__row',
                      isInteractive && 'insrcl-data-table__row--interactive',
                      resolvedRowClass
                    )}
                  >
                    {visibleColumns.map((column, colIndex) => {
                      const colKey = resolveColumnKey(column, colIndex);
                      const align = column.align ?? 'left';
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
                          style={getColumnStyle(column)}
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
                {visibleColumns.map((column, colIndex) => {
                  const colKey = resolveColumnKey(column, colIndex);
                  const align = column.align ?? 'left';
                  const footerContent =
                    typeof column.footer === 'function' ? column.footer(column) : column.footer;

                  return (
                    <td
                      key={colKey}
                      style={getColumnStyle(column)}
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
      </div>
    );
  }
);

export const DataTable = DataTableRender as unknown as DataTableComponent;
DataTable.displayName = 'DataTable';
