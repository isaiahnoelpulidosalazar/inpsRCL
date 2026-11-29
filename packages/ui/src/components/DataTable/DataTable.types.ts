import type { HTMLAttributes, MouseEvent, ReactElement, ReactNode, Ref } from 'react';

export type DataTableAlign = 'left' | 'center' | 'right';

export type DataTableSize = 'sm' | 'md' | 'lg';

export type DataTableVariant = 'default' | 'striped' | 'bordered';

export type DataTableCaptionSide = 'top' | 'bottom';

export type DataTableRowKey<T> = keyof T | ((row: T, rowIndex: number) => string | number);

export interface DataTableCellRenderContext<T, TValue = unknown> {
  /** Resolved value from `accessorFn` or `accessorKey` (or `undefined`). */
  value: TValue;
  /** Typed row data object. */
  row: T;
  /** Zero-based index of the current row in `data`. */
  rowIndex: number;
  /** Column definition metadata for this cell. */
  column: DataTableColumn<T>;
}

export interface DataTableColumn<T> {
  /** Unique identifier for the column. Defaults to `String(accessorKey)` or positional index. */
  id?: string;
  /** Header content rendered inside `<th>`. */
  header: ReactNode | ((column: DataTableColumn<T>) => ReactNode);
  /** Property key on row `T` used to extract the cell value. */
  accessorKey?: keyof T;
  /** Custom accessor function used to compute the cell value from `row`. */
  accessorFn?: (row: T, rowIndex: number) => unknown;
  /** Custom cell renderer receiving value, row, rowIndex, and column metadata. */
  cell?: (context: DataTableCellRenderContext<T>) => ReactNode;
  /** Optional footer content rendered inside `<tfoot>`. */
  footer?: ReactNode | ((column: DataTableColumn<T>) => ReactNode);
  /** Horizontal alignment for column header, cells, and footer. Defaults to `'left'`. */
  align?: DataTableAlign;
  /** Explicit column width (`number` is treated as pixels). */
  width?: number | string;
  /** Minimum column width (`number` is treated as pixels). */
  minWidth?: number | string;
  /** Maximum column width (`number` is treated as pixels). */
  maxWidth?: number | string;
  /** Truncate cell text overflow with an ellipsis. Defaults to `false`. */
  truncate?: boolean;
  /** Extra class name applied to the column `<th>` cell. */
  headerClassName?: string;
  /** Extra class name applied to body `<td>` cells (static or computed per row). */
  cellClassName?: string | ((row: T, rowIndex: number) => string | undefined);
  /** Accessible `aria-label` applied to `<th>`. */
  ariaLabel?: string;
  /** Omit this column from rendered output when `true`. Defaults to `false`. */
  hidden?: boolean;
}

export interface DataTableProps<T> extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Array of typed row items to render. */
  data: ReadonlyArray<T>;
  /** Typed column definitions describing headers, accessors, and cell renderers. */
  columns: ReadonlyArray<DataTableColumn<T>>;
  /** Key property on `T` or callback returning a unique React key per row. */
  rowKey?: DataTableRowKey<T>;
  /** Accessible table `<caption>` node. */
  caption?: ReactNode;
  /** Placement of the `<caption>` element. Defaults to `'top'`. */
  captionSide?: DataTableCaptionSide;
  /** Cell padding and typography scale. Defaults to `'md'`. */
  size?: DataTableSize;
  /** Table visual style variant. Defaults to `'default'`. */
  variant?: DataTableVariant;
  /** Highlight rows on pointer hover. Defaults to `true`. */
  hoverable?: boolean;
  /** Keep `<thead>` pinned while scrolling vertically. Defaults to `false`. */
  stickyHeader?: boolean;
  /** Optional max height for the scrollable table viewport (`number` in `px`). */
  maxHeight?: number | string;
  /** Render loading state (skeleton rows when empty, or loading indicator when data exists). Defaults to `false`. */
  loading?: boolean;
  /** Number of skeleton placeholder rows rendered when `loading` is `true` and `data` is empty. Defaults to `5`. */
  loadingRows?: number;
  /** Custom loading indicator node rendered instead of default skeleton rows / banner. */
  loadingState?: ReactNode;
  /** Accessible status message announced to screen readers while `loading` is `true`. Defaults to `'Loading table data...'`. */
  loadingLabel?: string;
  /** Title shown in the default empty state when `!loading && data.length === 0`. Defaults to `'No data available'`. */
  emptyTitle?: ReactNode;
  /** Optional description shown below `emptyTitle` in the default empty state. */
  emptyDescription?: ReactNode;
  /** Full custom empty state node rendered when `!loading && data.length === 0`. */
  emptyState?: ReactNode;
  /** Fallback node rendered when a cell's raw value is `null` or `undefined` and no `cell` renderer is provided. */
  emptyCellFallback?: ReactNode;
  /** Render `<tfoot>` when at least one visible column defines `footer`. Defaults to `true`. */
  showFooter?: boolean;
  /** Optional row click handler; enables keyboard activation (Enter/Space) and interactive row styling. */
  onRowClick?: (row: T, rowIndex: number, event: MouseEvent<HTMLTableRowElement>) => void;
  /** Extra class name applied to body `<tr>` rows (static or computed per row). */
  rowClassName?: string | ((row: T, rowIndex: number) => string | undefined);
  /** Extra class name applied directly to the `<table>` element. */
  tableClassName?: string;
}

export type DataTableComponent = (<T>(
  props: DataTableProps<T> & { ref?: Ref<HTMLDivElement> }
) => ReactElement | null) & {
  displayName?: string;
};
