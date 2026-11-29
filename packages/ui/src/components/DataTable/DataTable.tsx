import {
  forwardRef,
  isValidElement,
  useMemo,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { VisuallyHidden } from '../../primitives/VisuallyHidden';
import { cn } from '../../utils/cn';
import { Skeleton } from '../Feedback/Skeleton';
import type {
  DataTableColumn,
  DataTableComponent,
  DataTableProps,
  DataTableRowKey,
} from './DataTable.types';

function resolveDimension(value: number | string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return typeof value === 'number' ? `${value}px` : value;
}

function resolveColumnKey<T>(column: DataTableColumn<T>, index: number): string {
  if (column.id !== undefined && column.id.length > 0) {
    return column.id;
  }
  if (column.accessorKey !== undefined) {
    return String(column.accessorKey);
  }
  return `col-${index}`;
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

function resolveRawCellValue<T>(row: T, rowIndex: number, column: DataTableColumn<T>): unknown {
  if (column.accessorFn) {
    return column.accessorFn(row, rowIndex);
  }
  if (column.accessorKey !== undefined && row !== null && typeof row === 'object') {
    return row[column.accessorKey];
  }
  return undefined;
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
      loading = false,
      loadingRows = 5,
      loadingState,
      loadingLabel = 'Loading table data...',
      emptyTitle = 'No data available',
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

    const visibleColumns = useMemo(() => columns.filter((column) => !column.hidden), [columns]);

    const hasFooter = showFooter && visibleColumns.some((column) => column.footer !== undefined);

    const colSpan = Math.max(1, visibleColumns.length);
    const hasRows = data.length > 0;
    const isInitialLoading = loading && !hasRows;
    const isRefreshing = loading && hasRows;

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

                return (
                  <th
                    key={colKey}
                    scope="col"
                    aria-label={column.ariaLabel}
                    style={getColumnStyle(column)}
                    className={cn(
                      'insrcl-data-table__th',
                      `insrcl-data-table__cell--align-${align}`,
                      column.headerClassName
                    )}
                  >
                    {headerContent}
                  </th>
                );
              })}
            </tr>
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
                      <div className="insrcl-data-table__empty-title">{emptyTitle}</div>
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
              data.map((row, rowIndex) => {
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
