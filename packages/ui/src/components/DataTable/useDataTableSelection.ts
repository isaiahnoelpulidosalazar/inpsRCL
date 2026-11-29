import { useCallback, useMemo, type KeyboardEvent, type MouseEvent } from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import type {
  DataTableBulkActionContext,
  DataTableBulkActions,
  DataTableRowKey,
  DataTableRowKeyValue,
  DataTableSelectionMode,
} from './DataTable.types';
import {
  computeSelectionState,
  resolveDataTableRowKey,
  toggleRowSelectionKey,
  toggleSelectAllKeys,
} from './dataTableUtils';

export function useDataTableSelection({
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
}: {
  data: ReadonlyArray<unknown>;
  rowKey?: DataTableRowKey<unknown>;
  processedRows: ReadonlyArray<unknown>;
  visibleRows: ReadonlyArray<unknown>;
  selectable: boolean;
  selectionMode: DataTableSelectionMode;
  selectAllScope: 'page' | 'all';
  selectedRowKeysProp?: ReadonlyArray<DataTableRowKeyValue>;
  defaultSelectedRowKeys: ReadonlyArray<DataTableRowKeyValue>;
  onSelectionChange?: (selectedKeys: DataTableRowKeyValue[], selectedRows: unknown[]) => void;
  isRowSelectable?: (row: unknown, rowIndex: number) => boolean;
  selectOnRowClick: boolean;
  bulkActions?: DataTableBulkActions<unknown>;
  onRowClick?: (row: unknown, rowIndex: number, event: MouseEvent<HTMLTableRowElement>) => void;
}) {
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

  const resolvedSelectedRowKeys = useMemo(() => selectedRowKeysState ?? [], [selectedRowKeysState]);
  const selectedKeySet = useMemo(() => new Set(resolvedSelectedRowKeys), [resolvedSelectedRowKeys]);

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
    if (!canInteract || event.defaultPrevented || event.target !== event.currentTarget) {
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

  return {
    getStableRowKey,
    resolvedSelectedRowKeys,
    selectedKeySet,
    selectableScopeKeys,
    selectionSummary,
    handleToggleRowSelection,
    handleToggleSelectAll,
    clearSelection,
    resolvedBulkActions,
    showBulkActionBar,
    triggerRowInteraction,
    handleRowKeyDown,
  };
}
