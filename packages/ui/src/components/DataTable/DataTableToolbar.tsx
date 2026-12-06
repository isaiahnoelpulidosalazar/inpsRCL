import type { ReactNode } from 'react';
import { SearchIconSvg } from '../../utils/icons';

export function DataTableToolbar({
  searchable,
  searchLabel,
  searchPlaceholder,
  resolvedGlobalFilter,
  onGlobalFilterInputChange,
  toolbarActions,
}: {
  searchable: boolean;
  searchLabel: string;
  searchPlaceholder: string;
  resolvedGlobalFilter: string;
  onGlobalFilterInputChange: (nextValue: string) => void;
  toolbarActions: ReactNode;
}) {
  return (
    <div className="insrcl-data-table__toolbar">
      {searchable ? (
        <div className="insrcl-data-table__search">
          <SearchIconSvg className="insrcl-data-table__search-icon" />
          <input
            type="search"
            aria-label={searchLabel}
            placeholder={searchPlaceholder}
            value={resolvedGlobalFilter}
            onChange={(event) => onGlobalFilterInputChange(event.target.value)}
            className="insrcl-data-table__search-input"
          />
          {resolvedGlobalFilter.length > 0 ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onGlobalFilterInputChange('')}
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
  );
}

export function DataTableBulkBar({
  selectedCount,
  selectionSummaryLabel,
  showClearSelection,
  clearSelectionLabel,
  onClearSelection,
  resolvedBulkActions,
}: {
  selectedCount: number;
  selectionSummaryLabel?: (selectedCount: number) => ReactNode;
  showClearSelection: boolean;
  clearSelectionLabel: ReactNode;
  onClearSelection: () => void;
  resolvedBulkActions: ReactNode;
}) {
  return (
    <div role="region" aria-label="Bulk actions" className="insrcl-data-table__bulk-bar">
      <div className="insrcl-data-table__bulk-info">
        <span className="insrcl-data-table__bulk-summary">
          {selectionSummaryLabel
            ? selectionSummaryLabel(selectedCount)
            : `${selectedCount} selected`}
        </span>
        {showClearSelection ? (
          <button
            type="button"
            onClick={onClearSelection}
            className="insrcl-data-table__bulk-clear"
          >
            {clearSelectionLabel}
          </button>
        ) : null}
      </div>
      <div className="insrcl-data-table__bulk-actions">{resolvedBulkActions}</div>
    </div>
  );
}
