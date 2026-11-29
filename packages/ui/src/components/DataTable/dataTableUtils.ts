import type {
  DataTableColumn,
  DataTableColumnFilters,
  DataTableGlobalFilterFn,
  DataTableMultiSortTrigger,
  DataTableSortState,
} from './DataTable.types';

export function resolveColumnKey<T>(column: DataTableColumn<T>, index: number): string {
  if (column.id !== undefined && column.id.length > 0) {
    return column.id;
  }
  if (column.accessorKey !== undefined) {
    return String(column.accessorKey);
  }
  return `col-${index}`;
}

export function resolveRawCellValue<T>(
  row: T,
  rowIndex: number,
  column: DataTableColumn<T>
): unknown {
  if (column.accessorFn) {
    return column.accessorFn(row, rowIndex);
  }
  if (column.accessorKey !== undefined && row !== null && typeof row === 'object') {
    return row[column.accessorKey];
  }
  return undefined;
}

export function isColumnSortable<T>(column: DataTableColumn<T>, tableSortable: boolean): boolean {
  if (column.sortable !== undefined) {
    return column.sortable;
  }
  return tableSortable && (column.accessorKey !== undefined || column.accessorFn !== undefined);
}

export function isColumnFilterable<T>(column: DataTableColumn<T>): boolean {
  if (column.filterable !== undefined) {
    return column.filterable;
  }
  return column.accessorKey !== undefined || column.accessorFn !== undefined;
}

export function compareCellValues(a: unknown, b: unknown): number {
  if (a === b) {
    return 0;
  }

  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return 0;
    if (Number.isNaN(a)) return 1;
    if (Number.isNaN(b)) return -1;
    return a - b;
  }

  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }

  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }

  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

export function toggleSortState(
  current: ReadonlyArray<DataTableSortState>,
  columnId: string,
  options: {
    multiSort?: boolean;
    multiSortTrigger?: DataTableMultiSortTrigger;
    shiftKey?: boolean;
  } = {}
): DataTableSortState[] {
  const { multiSort = false, multiSortTrigger = 'click', shiftKey = false } = options;
  const existingIndex = current.findIndex((item) => item.id === columnId);
  const existing = existingIndex !== -1 ? current[existingIndex] : undefined;

  const nextDirection =
    existing === undefined ? 'asc' : existing.direction === 'asc' ? 'desc' : undefined;

  const isAdditive = multiSort && (multiSortTrigger === 'click' || shiftKey);

  if (!isAdditive) {
    if (nextDirection === undefined) {
      return [];
    }
    return [{ id: columnId, direction: nextDirection }];
  }

  if (existingIndex === -1) {
    return [...current, { id: columnId, direction: 'asc' }];
  }

  if (nextDirection === undefined) {
    return current.filter((item) => item.id !== columnId);
  }

  return current.map((item, idx) =>
    idx === existingIndex ? { ...item, direction: nextDirection } : item
  );
}

function defaultCellMatchesQuery<T>(
  row: T,
  query: string,
  column: DataTableColumn<T>,
  rowIndex: number
): boolean {
  const normalized = query.trim().toLowerCase();
  if (normalized.length === 0) {
    return true;
  }

  if (column.filterFn) {
    return column.filterFn(row, query, column, rowIndex);
  }

  const rawValue = resolveRawCellValue(row, rowIndex, column);
  if (rawValue === null || rawValue === undefined) {
    return false;
  }

  return String(rawValue).toLowerCase().includes(normalized);
}

export function filterDataRows<T>(
  rows: ReadonlyArray<T>,
  columns: ReadonlyArray<DataTableColumn<T>>,
  options: {
    globalFilter?: string;
    columnFilters?: DataTableColumnFilters;
    globalFilterFn?: DataTableGlobalFilterFn<T>;
    manualFiltering?: boolean;
  } = {}
): T[] {
  const {
    globalFilter = '',
    columnFilters = {},
    globalFilterFn,
    manualFiltering = false,
  } = options;

  if (manualFiltering) {
    return [...rows];
  }

  const trimmedGlobal = globalFilter.trim();
  const activeColumnEntries = Object.entries(columnFilters).filter(
    ([, value]) => value.trim().length > 0
  );

  if (trimmedGlobal.length === 0 && activeColumnEntries.length === 0) {
    return [...rows];
  }

  const columnMap = new Map<string, DataTableColumn<T>>();
  const filterableColumns: DataTableColumn<T>[] = [];
  columns.forEach((column, index) => {
    const key = resolveColumnKey(column, index);
    columnMap.set(key, column);
    if (!column.hidden && isColumnFilterable(column)) {
      filterableColumns.push(column);
    }
  });

  return rows.filter((row, rowIndex) => {
    for (const [colId, query] of activeColumnEntries) {
      const column = columnMap.get(colId);
      if (!column) {
        continue;
      }
      if (!defaultCellMatchesQuery(row, query, column, rowIndex)) {
        return false;
      }
    }

    if (trimmedGlobal.length > 0) {
      if (globalFilterFn) {
        return globalFilterFn(row, globalFilter, filterableColumns, rowIndex);
      }
      if (filterableColumns.length === 0) {
        return true;
      }
      return filterableColumns.some((column) =>
        defaultCellMatchesQuery(row, trimmedGlobal, column, rowIndex)
      );
    }

    return true;
  });
}

export function sortDataRows<T>(
  rows: ReadonlyArray<T>,
  columns: ReadonlyArray<DataTableColumn<T>>,
  sortBy: ReadonlyArray<DataTableSortState>,
  options: { manualSorting?: boolean } = {}
): T[] {
  if (options.manualSorting || sortBy.length === 0 || rows.length <= 1) {
    return [...rows];
  }

  const columnByKey = new Map<string, DataTableColumn<T>>();
  columns.forEach((column, index) => {
    columnByKey.set(resolveColumnKey(column, index), column);
  });

  const indexed = rows.map((row, index) => ({ row, index }));

  indexed.sort((entryA, entryB) => {
    for (const sort of sortBy) {
      const column = columnByKey.get(sort.id);
      if (!column) {
        continue;
      }

      if (column.sortFn) {
        const customComparison = column.sortFn(entryA.row, entryB.row, column);
        if (customComparison !== 0) {
          return sort.direction === 'desc' ? -customComparison : customComparison;
        }
        continue;
      }

      const valA = resolveRawCellValue(entryA.row, entryA.index, column);
      const valB = resolveRawCellValue(entryB.row, entryB.index, column);

      if (valA == null && valB == null) {
        continue;
      }
      if (valA == null) {
        // Keep null/undefined values at the bottom regardless of sort direction
        return 1;
      }
      if (valB == null) {
        return -1;
      }

      const comparison = compareCellValues(valA, valB);
      if (comparison !== 0) {
        return sort.direction === 'desc' ? -comparison : comparison;
      }
    }

    return entryA.index - entryB.index;
  });

  return indexed.map((entry) => entry.row);
}
