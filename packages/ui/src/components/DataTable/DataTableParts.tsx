import { isValidElement, type CSSProperties, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import type {
  DataTableColumn,
  DataTableColumnWidths,
  DataTableSortDirection,
} from './DataTable.types';

export const SKELETON_WIDTHS = ['72%', '56%', '84%', '64%'];

export function resolveDimension(value: number | string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  return typeof value === 'number' ? `${value}px` : value;
}

export function formatDefaultCellValue(value: unknown, emptyCellFallback: ReactNode): ReactNode {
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

export function getColumnStyle<T>(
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

export function getHeaderLabelText<T>(column: DataTableColumn<T>, fallbackId: string): string {
  if (typeof column.ariaLabel === 'string' && column.ariaLabel.length > 0) {
    return column.ariaLabel;
  }
  if (typeof column.header === 'string' || typeof column.header === 'number') {
    return String(column.header);
  }
  return fallbackId;
}

export function DefaultEmptyIcon() {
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

export function SortIndicatorIcon({ direction }: { direction?: DataTableSortDirection }) {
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

export function SearchIcon() {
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
