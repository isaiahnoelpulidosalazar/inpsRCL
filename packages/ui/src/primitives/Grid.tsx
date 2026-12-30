import { forwardRef, type CSSProperties, type ElementType, type ReactElement } from 'react';
import type { BreakpointKey } from '../hooks/useMediaQuery';
import { cn } from '../utils/cn';
import {
  extractBoxStyleAndRest,
  resolveDimensionValue,
  resolveSpaceValue,
  type BoxStyleProps,
  type DimensionPropValue,
  type PolymorphicComponentProps,
  type PolymorphicComponentPropsWithRef,
  type SpacingPropValue,
} from './styleProps';

export type GridResponsiveColumns = Partial<Record<BreakpointKey, number | string>>;

export type GridColumnsValue = number | string | GridResponsiveColumns;

export type GridRowsValue = number | string;

export type GridFlow = 'row' | 'column' | 'dense' | 'row dense' | 'column dense';

export type GridItemAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';

export type GridJustifyItems = 'start' | 'center' | 'end' | 'stretch';

export type GridContentDistribution =
  'start' | 'center' | 'end' | 'stretch' | 'between' | 'around' | 'evenly';

export interface GridOwnProps extends BoxStyleProps {
  /** Number of equal columns, explicit CSS template, or responsive breakpoint map (`{ base, sm, md, lg, xl, '2xl' }`). */
  columns?: GridColumnsValue;
  /** Number of equal rows or explicit CSS `grid-template-rows` string. */
  rows?: GridRowsValue;
  /** Auto-fit columns using a minimum child width (applied when `columns` is omitted). */
  minChildWidth?: DimensionPropValue;
  /** Grid gap for both rows and columns (spacing token key or CSS length). */
  gap?: SpacingPropValue;
  /** Row gap override (spacing token key or CSS length). */
  rowGap?: SpacingPropValue;
  /** Column gap override (spacing token key or CSS length). */
  columnGap?: SpacingPropValue;
  /** CSS `grid-auto-flow` placement algorithm. */
  flow?: GridFlow;
  /** CSS `grid-auto-rows` size template. */
  autoRows?: string;
  /** CSS `grid-auto-columns` size template. */
  autoColumns?: string;
  /** Vertical alignment of grid items (`align-items`). */
  align?: GridItemAlign;
  /** Horizontal alignment of grid items (`justify-items`). */
  justify?: GridJustifyItems;
  /** Vertical distribution of grid tracks (`align-content`). */
  alignContent?: GridContentDistribution;
  /** Horizontal distribution of grid tracks (`justify-content`). */
  justifyContent?: GridContentDistribution;
  /** Render as `inline-grid` instead of `grid`. Defaults to `false`. */
  inline?: boolean;
  /** Stretch grid width to `100%`. Defaults to `false`. */
  fullWidth?: boolean;
}

export type GridProps<T extends ElementType = 'div'> = PolymorphicComponentProps<T, GridOwnProps>;

export type GridComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, GridOwnProps>
) => ReactElement | null;

export interface GridItemOwnProps extends BoxStyleProps {
  /** Number of columns to span, or `'full'` (`1 / -1`). */
  colSpan?: number | 'full';
  /** Number of rows to span, or `'full'` (`1 / -1`). */
  rowSpan?: number | 'full';
  /** Explicit CSS `grid-column-start` line. */
  colStart?: number | string;
  /** Explicit CSS `grid-column-end` line. */
  colEnd?: number | string;
  /** Explicit CSS `grid-row-start` line. */
  rowStart?: number | string;
  /** Explicit CSS `grid-row-end` line. */
  rowEnd?: number | string;
  /** Named CSS `grid-area`. */
  area?: string;
}

export type GridItemProps<T extends ElementType = 'div'> = PolymorphicComponentProps<
  T,
  GridItemOwnProps
>;

export type GridItemComponent = <T extends ElementType = 'div'>(
  props: PolymorphicComponentPropsWithRef<T, GridItemOwnProps>
) => ReactElement | null;

const ALIGN_ITEM_MAP: Record<GridItemAlign, CSSProperties['alignItems']> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  stretch: 'stretch',
  baseline: 'baseline',
};

const CONTENT_DISTRIBUTION_MAP: Record<GridContentDistribution, string> = {
  start: 'start',
  center: 'center',
  end: 'end',
  stretch: 'stretch',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
};

function formatGridTrackTemplate(value: number | string): string {
  if (typeof value === 'number') {
    const count = Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 1;
    return `repeat(${count}, minmax(0, 1fr))`;
  }
  return value;
}

function isResponsiveColumns(columns: GridColumnsValue): columns is GridResponsiveColumns {
  return typeof columns === 'object' && columns !== null;
}

const RESPONSIVE_COLUMN_VARS: Record<BreakpointKey, string> = {
  base: '--inpsrcl-grid-cols',
  sm: '--inpsrcl-grid-cols-sm',
  md: '--inpsrcl-grid-cols-md',
  lg: '--inpsrcl-grid-cols-lg',
  xl: '--inpsrcl-grid-cols-xl',
  '2xl': '--inpsrcl-grid-cols-2xl',
};

const GridRender = forwardRef<Element, GridProps<'div'>>(function Grid(props, ref) {
  const {
    as,
    columns,
    rows,
    minChildWidth,
    gap,
    rowGap,
    columnGap,
    flow,
    autoRows,
    autoColumns,
    align,
    justify,
    alignContent,
    justifyContent,
    inline = false,
    fullWidth = false,
    className,
    style,
    children,
    ...boxAndDomProps
  } = props;

  const { computedStyle, restProps } = extractBoxStyleAndRest(boxAndDomProps);

  const gridStyle: CSSProperties & Record<string, string | number | undefined> = {
    ...computedStyle,
    display: computedStyle.display ?? (inline ? 'inline-grid' : 'grid'),
  };

  let hasResponsiveColumns = false;

  if (columns !== undefined) {
    if (isResponsiveColumns(columns)) {
      hasResponsiveColumns = true;
      for (const key of Object.keys(RESPONSIVE_COLUMN_VARS) as BreakpointKey[]) {
        const bpValue = columns[key];
        if (bpValue !== undefined) {
          gridStyle[RESPONSIVE_COLUMN_VARS[key]] = formatGridTrackTemplate(bpValue);
        }
      }
    } else {
      gridStyle.gridTemplateColumns = formatGridTrackTemplate(columns);
    }
  } else if (minChildWidth !== undefined) {
    const resolvedMin = resolveDimensionValue(minChildWidth);
    if (resolvedMin !== undefined) {
      gridStyle.gridTemplateColumns = `repeat(auto-fit, minmax(min(100%, ${resolvedMin}), 1fr))`;
    }
  }

  if (rows !== undefined) {
    gridStyle.gridTemplateRows = formatGridTrackTemplate(rows);
  }
  if (flow !== undefined) {
    gridStyle.gridAutoFlow = flow;
  }
  if (autoRows !== undefined) {
    gridStyle.gridAutoRows = autoRows;
  }
  if (autoColumns !== undefined) {
    gridStyle.gridAutoColumns = autoColumns;
  }
  if (align !== undefined) {
    gridStyle.alignItems = ALIGN_ITEM_MAP[align];
  }
  if (justify !== undefined) {
    gridStyle.justifyItems = justify;
  }
  if (alignContent !== undefined) {
    gridStyle.alignContent = CONTENT_DISTRIBUTION_MAP[alignContent];
  }
  if (justifyContent !== undefined) {
    gridStyle.justifyContent = CONTENT_DISTRIBUTION_MAP[justifyContent];
  }
  if (fullWidth && gridStyle.width === undefined) {
    gridStyle.width = '100%';
  }

  const resolvedGap = resolveSpaceValue(gap);
  const resolvedRowGap = resolveSpaceValue(rowGap);
  const resolvedColumnGap = resolveSpaceValue(columnGap);

  if (resolvedGap !== undefined) gridStyle.gap = resolvedGap;
  if (resolvedRowGap !== undefined) gridStyle.rowGap = resolvedRowGap;
  if (resolvedColumnGap !== undefined) gridStyle.columnGap = resolvedColumnGap;

  const Component = (as ?? 'div') as ElementType;
  const mergedStyle = style ? { ...gridStyle, ...style } : gridStyle;

  return (
    <Component
      ref={ref}
      className={cn(
        'inpsrcl-grid',
        inline && 'inpsrcl-grid--inline',
        fullWidth && 'inpsrcl-grid--full-width',
        hasResponsiveColumns && 'inpsrcl-grid--responsive',
        className
      )}
      style={mergedStyle}
      {...restProps}
    >
      {children}
    </Component>
  );
});

export const Grid = GridRender as unknown as GridComponent & { displayName?: string };
Grid.displayName = 'Grid';

const GridItemRender = forwardRef<Element, GridItemProps<'div'>>(function GridItem(props, ref) {
  const {
    as,
    colSpan,
    rowSpan,
    colStart,
    colEnd,
    rowStart,
    rowEnd,
    area,
    className,
    style,
    children,
    ...boxAndDomProps
  } = props;

  const { computedStyle, restProps } = extractBoxStyleAndRest(boxAndDomProps);
  const itemStyle: CSSProperties = { ...computedStyle };

  if (colSpan === 'full') {
    itemStyle.gridColumn = '1 / -1';
  } else if (typeof colSpan === 'number' && Number.isFinite(colSpan)) {
    itemStyle.gridColumn = `span ${Math.max(1, Math.floor(colSpan))} / span ${Math.max(1, Math.floor(colSpan))}`;
  }

  if (rowSpan === 'full') {
    itemStyle.gridRow = '1 / -1';
  } else if (typeof rowSpan === 'number' && Number.isFinite(rowSpan)) {
    itemStyle.gridRow = `span ${Math.max(1, Math.floor(rowSpan))} / span ${Math.max(1, Math.floor(rowSpan))}`;
  }

  if (colStart !== undefined) itemStyle.gridColumnStart = colStart;
  if (colEnd !== undefined) itemStyle.gridColumnEnd = colEnd;
  if (rowStart !== undefined) itemStyle.gridRowStart = rowStart;
  if (rowEnd !== undefined) itemStyle.gridRowEnd = rowEnd;
  if (area !== undefined) itemStyle.gridArea = area;

  const Component = (as ?? 'div') as ElementType;
  const mergedStyle = Object.keys(itemStyle).length > 0 ? { ...itemStyle, ...style } : style;

  return (
    <Component
      ref={ref}
      className={cn('inpsrcl-grid-item', className)}
      style={mergedStyle}
      {...restProps}
    >
      {children}
    </Component>
  );
});

export const GridItem = GridItemRender as unknown as GridItemComponent & { displayName?: string };
GridItem.displayName = 'GridItem';
