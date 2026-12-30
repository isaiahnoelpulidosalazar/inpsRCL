import {
  forwardRef,
  useCallback,
  useId,
  useMemo,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { VisuallyHidden } from '../../primitives/VisuallyHidden';
import { cn } from '../../utils/cn';
import { Pagination } from '../Navigation/Pagination';
import { computePageCount } from '../Navigation/paginationUtils';
import type {
  DataTableColumnFilters,
  DataTableColumnWidths,
  DataTableComponent,
  DataTableProps,
  DataTableSortState,
} from './DataTable.types';
import { DataTableBody, DataTableFooter } from './DataTableBody';
import { DataTableHeader } from './DataTableHeader';
import { resolveDimension } from './DataTableParts';
import { DataTableBulkBar, DataTableToolbar } from './DataTableToolbar';
import { filterDataRows, paginateDataRows, sortDataRows, toggleSortState } from './dataTableUtils';
import { useDataTableResize } from './useDataTableResize';
import { useDataTableSelection } from './useDataTableSelection';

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
    const headerBaseId = useId();
    const effectiveMinColumnWidth =
      minColumnWidth !== undefined && Number.isFinite(minColumnWidth) && minColumnWidth > 0
        ? Math.max(16, Math.floor(minColumnWidth))
        : 64;
    const hasExplicitMinColumnWidth = minColumnWidth !== undefined;
    const hasCustomColumnWidths = Object.keys(resolvedColumnWidths).length > 0;

    const {
      resizingColumnId,
      headerCellRefs,
      handleResizeReset,
      handleResizePointerDown,
      handleResizeKeyDown,
    } = useDataTableResize({
      resolvedColumnWidths,
      setColumnWidthsState,
      effectiveMinColumnWidth,
      maxColumnWidth,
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

    const selection = useDataTableSelection({
      data,
      rowKey,
      processedRows,
      visibleRows,
      selectable,
      selectionMode,
      selectAllScope,
      selectedRowKeysProp,
      defaultSelectedRowKeys,
      onSelectionChange,
      isRowSelectable,
      selectOnRowClick,
      bulkActions,
      onRowClick,
    });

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
          'inpsrcl-data-table',
          `inpsrcl-data-table--size-${size}`,
          `inpsrcl-data-table--${variant}`,
          hoverable && 'inpsrcl-data-table--hoverable',
          stickyHeader && 'inpsrcl-data-table--sticky-header',
          columnResizing && 'inpsrcl-data-table--resizable',
          hasCustomColumnWidths && 'inpsrcl-data-table--has-column-widths',
          resizingColumnId !== null && 'inpsrcl-data-table--resizing',
          isRefreshing && 'inpsrcl-data-table--refreshing',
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
          <DataTableToolbar
            searchable={searchable}
            searchLabel={searchLabel}
            searchPlaceholder={searchPlaceholder}
            resolvedGlobalFilter={resolvedGlobalFilter}
            onGlobalFilterInputChange={handleGlobalFilterInputChange}
            toolbarActions={toolbarActions}
          />
        ) : null}

        {selection.showBulkActionBar ? (
          <DataTableBulkBar
            selectedCount={selection.resolvedSelectedRowKeys.length}
            selectionSummaryLabel={selectionSummaryLabel}
            showClearSelection={showClearSelection}
            clearSelectionLabel={clearSelectionLabel}
            onClearSelection={selection.clearSelection}
            resolvedBulkActions={selection.resolvedBulkActions}
          />
        ) : null}

        {isRefreshing ? (
          <div className="inpsrcl-data-table__loading-bar" aria-hidden="true">
            {loadingState ?? <span className="inpsrcl-data-table__loading-bar-fill" />}
          </div>
        ) : null}

        <table
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-busy={loading ? true : undefined}
          className={cn('inpsrcl-data-table__table', tableClassName)}
        >
          {caption !== undefined && caption !== null && caption !== false ? (
            <caption
              className={cn(
                'inpsrcl-data-table__caption',
                `inpsrcl-data-table__caption--${captionSide}`
              )}
            >
              {caption}
            </caption>
          ) : null}

          <DataTableHeader
            visibleColumns={visibleColumns}
            selectable={selectable}
            selectionMode={selectionMode}
            size={size}
            selectAllLabel={selectAllLabel}
            selectionSummary={selection.selectionSummary}
            loading={loading}
            selectableScopeKeys={selection.selectableScopeKeys}
            onToggleSelectAll={selection.handleToggleSelectAll}
            sortable={sortable}
            multiSort={multiSort}
            resolvedSortBy={resolvedSortBy}
            onSortToggle={handleSortToggle}
            columnResizing={columnResizing}
            resolvedColumnWidths={resolvedColumnWidths}
            effectiveMinColumnWidth={effectiveMinColumnWidth}
            hasExplicitMinColumnWidth={hasExplicitMinColumnWidth}
            maxColumnWidth={maxColumnWidth}
            resizingColumnId={resizingColumnId}
            headerBaseId={headerBaseId}
            headerCellRefs={headerCellRefs}
            onResizePointerDown={handleResizePointerDown}
            onResizeKeyDown={handleResizeKeyDown}
            onResizeReset={handleResizeReset}
            columnFiltering={columnFiltering}
            resolvedColumnFilters={resolvedColumnFilters}
            onColumnFilterChange={handleColumnFilterChange}
          />

          <DataTableBody
            isInitialLoading={isInitialLoading}
            loadingState={loadingState}
            colSpan={colSpan}
            resolvedLoadingRowCount={resolvedLoadingRowCount}
            selectable={selectable}
            visibleColumns={visibleColumns}
            columnResizing={columnResizing}
            effectiveMinColumnWidth={effectiveMinColumnWidth}
            maxColumnWidth={maxColumnWidth}
            resolvedColumnWidths={resolvedColumnWidths}
            hasExplicitMinColumnWidth={hasExplicitMinColumnWidth}
            hasRows={hasRows}
            emptyState={emptyState}
            resolvedEmptyTitle={resolvedEmptyTitle}
            emptyDescription={emptyDescription}
            visibleRows={visibleRows}
            getStableRowKey={selection.getStableRowKey}
            rowClassName={rowClassName}
            isRowSelectable={isRowSelectable}
            selectedKeySet={selection.selectedKeySet}
            onRowClick={onRowClick}
            selectOnRowClick={selectOnRowClick}
            paginated={paginated}
            manualPagination={manualPagination}
            resolvedPage={resolvedPage}
            resolvedPageSize={resolvedPageSize}
            onRowInteraction={selection.triggerRowInteraction}
            onRowKeyDown={selection.handleRowKeyDown}
            size={size}
            getRowSelectionLabel={getRowSelectionLabel}
            onToggleRowSelection={selection.handleToggleRowSelection}
            emptyCellFallback={emptyCellFallback}
          />

          {hasFooter ? (
            <DataTableFooter
              selectable={selectable}
              visibleColumns={visibleColumns}
              columnResizing={columnResizing}
              effectiveMinColumnWidth={effectiveMinColumnWidth}
              maxColumnWidth={maxColumnWidth}
              resolvedColumnWidths={resolvedColumnWidths}
              hasExplicitMinColumnWidth={hasExplicitMinColumnWidth}
            />
          ) : null}
        </table>

        {paginated ? (
          <div className="inpsrcl-data-table__pagination">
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
