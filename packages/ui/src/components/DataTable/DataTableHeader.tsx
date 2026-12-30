import type {
  KeyboardEvent,
  MouseEvent,
  MutableRefObject,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { cn } from '../../utils/cn';
import { Checkbox } from '../Checkbox/Checkbox';
import type {
  DataTableColumn,
  DataTableColumnFilters,
  DataTableColumnWidths,
  DataTableRowKeyValue,
  DataTableSelectionMode,
  DataTableSize,
  DataTableSortState,
} from './DataTable.types';
import { SortIndicatorIcon, getColumnStyle, getHeaderLabelText } from './DataTableParts';
import {
  isColumnFilterable,
  isColumnResizable,
  isColumnSortable,
  parsePixelWidth,
  resolveColumnKey,
  resolveColumnWidthBounds,
  type DataTableSelectionScopeSummary,
} from './dataTableUtils';

export function DataTableHeader({
  visibleColumns,
  selectable,
  selectionMode,
  size,
  selectAllLabel,
  selectionSummary,
  loading,
  selectableScopeKeys,
  onToggleSelectAll,
  sortable,
  multiSort,
  resolvedSortBy,
  onSortToggle,
  columnResizing,
  resolvedColumnWidths,
  effectiveMinColumnWidth,
  hasExplicitMinColumnWidth,
  maxColumnWidth,
  resizingColumnId,
  headerBaseId,
  headerCellRefs,
  onResizePointerDown,
  onResizeKeyDown,
  onResizeReset,
  columnFiltering,
  resolvedColumnFilters,
  onColumnFilterChange,
}: {
  visibleColumns: ReadonlyArray<DataTableColumn<unknown>>;
  selectable: boolean;
  selectionMode: DataTableSelectionMode;
  size: DataTableSize;
  selectAllLabel: string;
  selectionSummary: DataTableSelectionScopeSummary;
  loading: boolean;
  selectableScopeKeys: ReadonlyArray<DataTableRowKeyValue>;
  onToggleSelectAll: () => void;
  sortable: boolean;
  multiSort: boolean;
  resolvedSortBy: ReadonlyArray<DataTableSortState>;
  onSortToggle: (columnId: string, event: MouseEvent<HTMLButtonElement>) => void;
  columnResizing: boolean;
  resolvedColumnWidths: DataTableColumnWidths;
  effectiveMinColumnWidth: number;
  hasExplicitMinColumnWidth: boolean;
  maxColumnWidth: number | undefined;
  resizingColumnId: string | null;
  headerBaseId: string;
  headerCellRefs: MutableRefObject<Map<string, HTMLTableCellElement>>;
  onResizePointerDown: (
    colKey: string,
    column: DataTableColumn<unknown>,
    event: ReactPointerEvent<HTMLDivElement>
  ) => void;
  onResizeKeyDown: (
    colKey: string,
    column: DataTableColumn<unknown>,
    event: KeyboardEvent<HTMLDivElement>
  ) => void;
  onResizeReset: (colKey: string) => void;
  columnFiltering: boolean;
  resolvedColumnFilters: DataTableColumnFilters;
  onColumnFilterChange: (columnId: string, nextQuery: string) => void;
}) {
  return (
    <thead className="inpsrcl-data-table__head">
      <tr className="inpsrcl-data-table__head-row">
        {selectable ? (
          <th
            scope="col"
            aria-label={selectionMode === 'single' ? 'Select' : undefined}
            className="inpsrcl-data-table__th inpsrcl-data-table__th--selection"
          >
            {selectionMode === 'multiple' ? (
              <Checkbox
                size={size}
                aria-label={selectAllLabel}
                checked={selectionSummary.allSelected}
                indeterminate={selectionSummary.someSelected}
                disabled={loading || selectableScopeKeys.length === 0}
                onCheckedChange={() => onToggleSelectAll()}
                className="inpsrcl-data-table__selection-checkbox"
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
          const bounds = resolveColumnWidthBounds(column, effectiveMinColumnWidth, maxColumnWidth);
          const currentNumericWidth = resolvedColumnWidths[colKey] ?? parsePixelWidth(column.width);
          const isActiveResizing = resizingColumnId === colKey;
          const headerLabelId =
            canResize && !column.ariaLabel ? `${headerBaseId}-col-${colIndex}` : undefined;
          const sortIndex = canSort ? resolvedSortBy.findIndex((item) => item.id === colKey) : -1;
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
                'inpsrcl-data-table__th',
                `inpsrcl-data-table__cell--align-${align}`,
                canSort && 'inpsrcl-data-table__th--sortable',
                canResize && 'inpsrcl-data-table__th--resizable',
                activeSort && 'inpsrcl-data-table__th--sorted',
                column.headerClassName
              )}
            >
              {canSort ? (
                <button
                  type="button"
                  onClick={(event) => onSortToggle(colKey, event)}
                  className={cn(
                    'inpsrcl-data-table__sort-button',
                    `inpsrcl-data-table__sort-button--align-${align}`
                  )}
                >
                  <span id={headerLabelId} className="inpsrcl-data-table__sort-label">
                    {headerContent}
                  </span>
                  <SortIndicatorIcon direction={activeSort?.direction} />
                  {multiSort && resolvedSortBy.length > 1 && sortIndex !== -1 ? (
                    <span className="inpsrcl-data-table__sort-priority" aria-hidden="true">
                      {sortIndex + 1}
                    </span>
                  ) : null}
                </button>
              ) : headerLabelId ? (
                <span id={headerLabelId} className="inpsrcl-data-table__header-label">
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
                  onPointerDown={(event) => onResizePointerDown(colKey, column, event)}
                  onClick={(event) => event.stopPropagation()}
                  onKeyDown={(event) => onResizeKeyDown(colKey, column, event)}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                    onResizeReset(colKey);
                  }}
                  className={cn(
                    'inpsrcl-data-table__resize-handle',
                    isActiveResizing && 'inpsrcl-data-table__resize-handle--active'
                  )}
                />
              ) : null}
            </th>
          );
        })}
      </tr>

      {columnFiltering ? (
        <tr className="inpsrcl-data-table__filter-row">
          {selectable ? (
            <th
              scope="col"
              aria-hidden="true"
              className="inpsrcl-data-table__filter-th inpsrcl-data-table__filter-th--selection"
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
                className="inpsrcl-data-table__filter-th"
              >
                {canFilter ? (
                  <input
                    type="search"
                    aria-label={`Filter ${headerText}`}
                    placeholder={column.filterPlaceholder ?? `Filter ${headerText}...`}
                    value={filterValue}
                    onChange={(event) => onColumnFilterChange(colKey, event.target.value)}
                    className="inpsrcl-data-table__column-filter-input"
                  />
                ) : null}
              </th>
            );
          })}
        </tr>
      ) : null}
    </thead>
  );
}
