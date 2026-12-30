import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { Checkbox } from '../Checkbox/Checkbox';
import { Skeleton } from '../Feedback/Skeleton';
import type {
  DataTableColumn,
  DataTableColumnWidths,
  DataTableRowKeyValue,
  DataTableSize,
} from './DataTable.types';
import {
  DefaultEmptyIcon,
  SKELETON_WIDTHS,
  formatDefaultCellValue,
  getColumnStyle,
} from './DataTableParts';
import {
  isColumnResizable,
  resolveColumnKey,
  resolveColumnWidthBounds,
  resolveRawCellValue,
} from './dataTableUtils';

export function DataTableBody({
  isInitialLoading,
  loadingState,
  colSpan,
  resolvedLoadingRowCount,
  selectable,
  visibleColumns,
  columnResizing,
  effectiveMinColumnWidth,
  maxColumnWidth,
  resolvedColumnWidths,
  hasExplicitMinColumnWidth,
  hasRows,
  emptyState,
  resolvedEmptyTitle,
  emptyDescription,
  visibleRows,
  getStableRowKey,
  rowClassName,
  isRowSelectable,
  selectedKeySet,
  onRowClick,
  selectOnRowClick,
  paginated,
  manualPagination,
  resolvedPage,
  resolvedPageSize,
  onRowInteraction,
  onRowKeyDown,
  size,
  getRowSelectionLabel,
  onToggleRowSelection,
  emptyCellFallback,
}: {
  isInitialLoading: boolean;
  loadingState: ReactNode;
  colSpan: number;
  resolvedLoadingRowCount: number;
  selectable: boolean;
  visibleColumns: ReadonlyArray<DataTableColumn<unknown>>;
  columnResizing: boolean;
  effectiveMinColumnWidth: number;
  maxColumnWidth: number | undefined;
  resolvedColumnWidths: DataTableColumnWidths;
  hasExplicitMinColumnWidth: boolean;
  hasRows: boolean;
  emptyState: ReactNode;
  resolvedEmptyTitle: ReactNode;
  emptyDescription: ReactNode;
  visibleRows: ReadonlyArray<unknown>;
  getStableRowKey: (row: unknown, fallbackIndex: number) => DataTableRowKeyValue;
  rowClassName?: string | ((row: unknown, rowIndex: number) => string | undefined);
  isRowSelectable?: (row: unknown, rowIndex: number) => boolean;
  selectedKeySet: Set<DataTableRowKeyValue>;
  onRowClick?: (row: unknown, rowIndex: number, event: MouseEvent<HTMLTableRowElement>) => void;
  selectOnRowClick: boolean;
  paginated: boolean;
  manualPagination: boolean;
  resolvedPage: number;
  resolvedPageSize: number;
  onRowInteraction: (
    row: unknown,
    rowIndex: number,
    rowKeyVal: DataTableRowKeyValue,
    isRowSelectableFlag: boolean,
    isSelected: boolean,
    event: MouseEvent<HTMLTableRowElement>
  ) => void;
  onRowKeyDown: (
    row: unknown,
    rowIndex: number,
    rowKeyVal: DataTableRowKeyValue,
    isRowSelectableFlag: boolean,
    isSelected: boolean,
    event: KeyboardEvent<HTMLTableRowElement>
  ) => void;
  size: DataTableSize;
  getRowSelectionLabel?: (row: unknown, rowIndex: number) => string;
  onToggleRowSelection: (key: DataTableRowKeyValue, checked: boolean) => void;
  emptyCellFallback: ReactNode;
}) {
  return (
    <tbody className="inpsrcl-data-table__body">
      {isInitialLoading ? (
        loadingState !== undefined ? (
          <tr className="inpsrcl-data-table__state-row">
            <td colSpan={colSpan} className="inpsrcl-data-table__state-cell">
              {loadingState}
            </td>
          </tr>
        ) : (
          Array.from({ length: resolvedLoadingRowCount }, (_, rowIdx) => (
            <tr
              key={`loading-row-${rowIdx}`}
              className="inpsrcl-data-table__row inpsrcl-data-table__row--loading"
              aria-hidden="true"
            >
              {selectable ? (
                <td className="inpsrcl-data-table__td inpsrcl-data-table__td--selection">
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
                      'inpsrcl-data-table__td',
                      `inpsrcl-data-table__cell--align-${column.align ?? 'left'}`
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
        <tr className="inpsrcl-data-table__state-row">
          <td colSpan={colSpan} className="inpsrcl-data-table__state-cell">
            {emptyState !== undefined ? (
              emptyState
            ) : (
              <div className="inpsrcl-data-table__empty">
                <DefaultEmptyIcon />
                <div className="inpsrcl-data-table__empty-title">{resolvedEmptyTitle}</div>
                {emptyDescription !== undefined && emptyDescription !== null ? (
                  <div className="inpsrcl-data-table__empty-description">{emptyDescription}</div>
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
            typeof onRowClick === 'function' || (selectable && selectOnRowClick && rowCanSelect);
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
                  ? (event) => onRowInteraction(row, rowIndex, key, rowCanSelect, isSelected, event)
                  : undefined
              }
              onKeyDown={
                isInteractive
                  ? (event) => onRowKeyDown(row, rowIndex, key, rowCanSelect, isSelected, event)
                  : undefined
              }
              className={cn(
                'inpsrcl-data-table__row',
                isInteractive && 'inpsrcl-data-table__row--interactive',
                isSelected && 'inpsrcl-data-table__row--selected',
                resolvedRowClass
              )}
            >
              {selectable ? (
                <td
                  className="inpsrcl-data-table__td inpsrcl-data-table__td--selection"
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
                    onCheckedChange={(checked) => onToggleRowSelection(key, checked)}
                    className="inpsrcl-data-table__selection-checkbox"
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
                      'inpsrcl-data-table__td',
                      `inpsrcl-data-table__cell--align-${align}`,
                      column.truncate && 'inpsrcl-data-table__td--truncate',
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
  );
}

export function DataTableFooter({
  selectable,
  visibleColumns,
  columnResizing,
  effectiveMinColumnWidth,
  maxColumnWidth,
  resolvedColumnWidths,
  hasExplicitMinColumnWidth,
}: {
  selectable: boolean;
  visibleColumns: ReadonlyArray<DataTableColumn<unknown>>;
  columnResizing: boolean;
  effectiveMinColumnWidth: number;
  maxColumnWidth: number | undefined;
  resolvedColumnWidths: DataTableColumnWidths;
  hasExplicitMinColumnWidth: boolean;
}) {
  return (
    <tfoot className="inpsrcl-data-table__foot">
      <tr className="inpsrcl-data-table__foot-row">
        {selectable ? (
          <td className="inpsrcl-data-table__tf inpsrcl-data-table__tf--selection" />
        ) : null}

        {visibleColumns.map((column, colIndex) => {
          const colKey = resolveColumnKey(column, colIndex);
          const align = column.align ?? 'left';
          const canResize = isColumnResizable(column, columnResizing);
          const bounds = resolveColumnWidthBounds(column, effectiveMinColumnWidth, maxColumnWidth);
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
              className={cn('inpsrcl-data-table__tf', `inpsrcl-data-table__cell--align-${align}`)}
            >
              {footerContent ?? null}
            </td>
          );
        })}
      </tr>
    </tfoot>
  );
}
