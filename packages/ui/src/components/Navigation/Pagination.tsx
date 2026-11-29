import {
  forwardRef,
  useCallback,
  useId,
  useMemo,
  type ChangeEvent,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import {
  computePageCount,
  computePageRangeInfo,
  computePaginationRange,
  type PageRangeInfo,
} from './paginationUtils';

export type PaginationSize = 'sm' | 'md' | 'lg';

export type PaginationVariant = 'outline' | 'filled' | 'ghost';

export type PaginationRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'full';

export type PaginationAlign = 'start' | 'center' | 'end' | 'between';

export type PaginationInfoPosition = 'start' | 'end';

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  /** Controlled 1-based current page number. */
  page?: number;
  /** Initial 1-based current page number for uncontrolled usage. Defaults to `1`. */
  defaultPage?: number;
  /** Callback fired when the active page changes. */
  onPageChange?: (page: number) => void;
  /** Explicit total number of pages. Computed from `totalItems` and `pageSize` when omitted. */
  totalPages?: number;
  /** Total item count across all pages, used to compute page count and range info. */
  totalItems?: number;
  /** Controlled number of items per page. */
  pageSize?: number;
  /** Initial number of items per page for uncontrolled usage. Defaults to `10`. */
  defaultPageSize?: number;
  /** Callback fired when the user changes page size via the page-size selector. */
  onPageSizeChange?: (pageSize: number) => void;
  /** Available page size options rendered in a page-size selector when provided. */
  pageSizeOptions?: ReadonlyArray<number>;
  /** Reset `page` to `1` whenever the page size changes. Defaults to `true`. */
  resetPageOnPageSizeChange?: boolean;
  /** Display item/page range summary text. Defaults to `true` when `totalItems` is provided. */
  showPageSizeInfo?: boolean;
  /** Custom formatter for the page size info summary text. */
  formatPageSizeInfo?: (info: PageRangeInfo) => ReactNode;
  /** Placement of page size info and selector relative to page buttons. Defaults to `'start'`. */
  pageSizeInfoPosition?: PaginationInfoPosition;
  /** Accessible label for the page-size selector. Defaults to `'Rows per page'`. */
  pageSizeLabel?: ReactNode;
  /** Number of sibling pages visible on either side of the current page. Defaults to `1`. */
  siblingCount?: number;
  /** Number of boundary pages always visible at the start and end. Defaults to `1`. */
  boundaryCount?: number;
  /** Render previous/next page buttons. Defaults to `true`. */
  showPrevNext?: boolean;
  /** Render first/last page buttons. Defaults to `false`. */
  showFirstLast?: boolean;
  /** Custom content for the previous-page button. */
  prevLabel?: ReactNode;
  /** Custom content for the next-page button. */
  nextLabel?: ReactNode;
  /** Custom content for the first-page button. */
  firstLabel?: ReactNode;
  /** Custom content for the last-page button. */
  lastLabel?: ReactNode;
  /** Custom ellipsis indicator node. Defaults to `'…'`. */
  ellipsisLabel?: ReactNode;
  /** Visual style variant for page buttons. Defaults to `'outline'`. */
  variant?: PaginationVariant;
  /** Button and text size scale. Defaults to `'md'`. */
  size?: PaginationSize;
  /** Border radius token scale for pagination buttons. Defaults to `'md'`. */
  radius?: PaginationRadius;
  /** Horizontal alignment of the pagination container. Defaults to `'between'` with info, else `'start'`. */
  align?: PaginationAlign;
  /** Disable all pagination controls. Defaults to `false`. */
  disabled?: boolean;
}

function ChevronLeftIcon() {
  return (
    <svg
      className="insrcl-pagination__icon"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M10 3.5L5.5 8 10 12.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      className="insrcl-pagination__icon"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6 3.5L10.5 8 6 12.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronsLeftIcon() {
  return (
    <svg
      className="insrcl-pagination__icon"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M11.5 3.5L7 8l4.5 4.5M7.5 3.5L3 8l4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronsRightIcon() {
  return (
    <svg
      className="insrcl-pagination__icon"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4.5 3.5L9 8l-4.5 4.5M8.5 3.5L13 8l-4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function defaultFormatPageSizeInfo(info: PageRangeInfo, hasTotalItems: boolean): ReactNode {
  if (hasTotalItems) {
    if (info.totalItems === 0) {
      return 'Showing 0 of 0';
    }
    return `Showing ${info.startItem}–${info.endItem} of ${info.totalItems}`;
  }

  return `Page ${info.page} of ${info.totalPages}`;
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(
  function Pagination(props, ref) {
    const {
      page: pageProp,
      defaultPage = 1,
      onPageChange,
      totalPages: totalPagesProp,
      totalItems,
      pageSize: pageSizeProp,
      defaultPageSize = 10,
      onPageSizeChange,
      pageSizeOptions,
      resetPageOnPageSizeChange = true,
      showPageSizeInfo,
      formatPageSizeInfo,
      pageSizeInfoPosition = 'start',
      pageSizeLabel = 'Rows per page',
      siblingCount = 1,
      boundaryCount = 1,
      showPrevNext = true,
      showFirstLast = false,
      prevLabel,
      nextLabel,
      firstLabel,
      lastLabel,
      ellipsisLabel = '…',
      variant = 'outline',
      size = 'md',
      radius = 'md',
      align,
      disabled = false,
      'aria-label': ariaLabel = 'Pagination',
      className,
      ...restProps
    } = props;

    const selectId = useId();

    const [currentPageRaw, setCurrentPage] = useControllableState<number>({
      value: pageProp,
      defaultValue: defaultPage,
      onChange: onPageChange,
    });

    const [currentPageSizeRaw, setCurrentPageSize] = useControllableState<number>({
      value: pageSizeProp,
      defaultValue: defaultPageSize,
      onChange: onPageSizeChange,
    });

    const resolvedPageSize = Math.max(1, Math.floor(currentPageSizeRaw || 10));
    const hasTotalItems = totalItems !== undefined;
    const isZeroItems = hasTotalItems && totalItems <= 0;

    const computedPages = hasTotalItems ? computePageCount(totalItems, resolvedPageSize) : 1;
    const resolvedTotalPages = Math.max(
      1,
      totalPagesProp !== undefined ? Math.floor(totalPagesProp) : computedPages
    );

    const resolvedPage = Math.min(Math.max(1, Math.floor(currentPageRaw || 1)), resolvedTotalPages);

    const goToPage = useCallback(
      (nextPage: number) => {
        if (disabled || isZeroItems) {
          return;
        }
        const clamped = Math.min(Math.max(1, Math.floor(nextPage)), resolvedTotalPages);
        if (clamped !== resolvedPage) {
          setCurrentPage(clamped);
        }
      },
      [disabled, isZeroItems, resolvedPage, resolvedTotalPages, setCurrentPage]
    );

    const handlePageSizeSelectChange = useCallback(
      (event: ChangeEvent<HTMLSelectElement>) => {
        if (disabled) {
          return;
        }
        const nextSize = Number(event.target.value);
        if (!Number.isFinite(nextSize) || nextSize <= 0) {
          return;
        }
        setCurrentPageSize(nextSize);
        if (resetPageOnPageSizeChange && resolvedPage !== 1) {
          setCurrentPage(1);
        } else if (hasTotalItems) {
          const nextTotalPages = Math.max(1, computePageCount(totalItems, nextSize));
          if (resolvedPage > nextTotalPages) {
            setCurrentPage(nextTotalPages);
          }
        }
      },
      [
        disabled,
        hasTotalItems,
        resetPageOnPageSizeChange,
        resolvedPage,
        setCurrentPage,
        setCurrentPageSize,
        totalItems,
      ]
    );

    const rangeItems = useMemo(
      () =>
        computePaginationRange({
          page: resolvedPage,
          totalPages: resolvedTotalPages,
          siblingCount,
          boundaryCount,
        }),
      [boundaryCount, resolvedPage, resolvedTotalPages, siblingCount]
    );

    const pageInfo = useMemo<PageRangeInfo>(() => {
      if (hasTotalItems) {
        return computePageRangeInfo(resolvedPage, resolvedPageSize, totalItems);
      }
      return {
        startItem: 0,
        endItem: 0,
        totalItems: 0,
        totalPages: resolvedTotalPages,
        page: resolvedPage,
        pageSize: resolvedPageSize,
      };
    }, [hasTotalItems, resolvedPage, resolvedPageSize, resolvedTotalPages, totalItems]);

    const shouldShowPageSizeInfo = showPageSizeInfo ?? hasTotalItems;
    const shouldShowPageSizeSelector =
      Array.isArray(pageSizeOptions) && pageSizeOptions.length > 0;
    const hasMetaSection = shouldShowPageSizeInfo || shouldShowPageSizeSelector;
    const resolvedAlign = align ?? (hasMetaSection ? 'between' : 'start');

    const isAtFirstPage = disabled || isZeroItems || resolvedPage <= 1;
    const isAtLastPage = disabled || isZeroItems || resolvedPage >= resolvedTotalPages;

    const metaSection = hasMetaSection ? (
      <div className="insrcl-pagination__meta">
        {shouldShowPageSizeInfo ? (
          <div className="insrcl-pagination__info">
            {formatPageSizeInfo
              ? formatPageSizeInfo(pageInfo)
              : defaultFormatPageSizeInfo(pageInfo, hasTotalItems)}
          </div>
        ) : null}

        {shouldShowPageSizeSelector ? (
          <div className="insrcl-pagination__page-size">
            <label htmlFor={selectId} className="insrcl-pagination__page-size-label">
              {pageSizeLabel}
            </label>
            <select
              id={selectId}
              className="insrcl-pagination__page-size-select"
              value={resolvedPageSize}
              disabled={disabled}
              onChange={handlePageSizeSelectChange}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
    ) : null;

    return (
      <nav
        ref={ref}
        aria-label={ariaLabel}
        data-disabled={disabled ? 'true' : undefined}
        className={cn(
          'insrcl-pagination',
          `insrcl-pagination--${variant}`,
          `insrcl-pagination--size-${size}`,
          `insrcl-pagination--radius-${radius}`,
          `insrcl-pagination--align-${resolvedAlign}`,
          disabled && 'insrcl-pagination--disabled',
          className
        )}
        {...restProps}
      >
        {pageSizeInfoPosition === 'start' ? metaSection : null}

        <ul className="insrcl-pagination__list">
          {showFirstLast ? (
            <li className="insrcl-pagination__item">
              <button
                type="button"
                className="insrcl-pagination__button insrcl-pagination__button--nav"
                aria-label="Go to first page"
                disabled={isAtFirstPage}
                onClick={() => goToPage(1)}
              >
                {firstLabel ?? <ChevronsLeftIcon />}
              </button>
            </li>
          ) : null}

          {showPrevNext ? (
            <li className="insrcl-pagination__item">
              <button
                type="button"
                className="insrcl-pagination__button insrcl-pagination__button--nav"
                aria-label="Go to previous page"
                disabled={isAtFirstPage}
                onClick={() => goToPage(resolvedPage - 1)}
              >
                {prevLabel ?? <ChevronLeftIcon />}
              </button>
            </li>
          ) : null}

          {rangeItems.map((item) => {
            if (item.type === 'start-ellipsis' || item.type === 'end-ellipsis') {
              return (
                <li
                  key={item.key}
                  className="insrcl-pagination__item insrcl-pagination__item--ellipsis"
                >
                  <span className="insrcl-pagination__ellipsis" aria-hidden="true">
                    {ellipsisLabel}
                  </span>
                </li>
              );
            }

            const pageNumber = item.page!;
            const isCurrent = !isZeroItems && pageNumber === resolvedPage;

            return (
              <li key={item.key} className="insrcl-pagination__item">
                <button
                  type="button"
                  className={cn(
                    'insrcl-pagination__button',
                    isCurrent && 'insrcl-pagination__button--current'
                  )}
                  aria-label={`Page ${pageNumber}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  disabled={disabled || isZeroItems}
                  onClick={() => goToPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              </li>
            );
          })}

          {showPrevNext ? (
            <li className="insrcl-pagination__item">
              <button
                type="button"
                className="insrcl-pagination__button insrcl-pagination__button--nav"
                aria-label="Go to next page"
                disabled={isAtLastPage}
                onClick={() => goToPage(resolvedPage + 1)}
              >
                {nextLabel ?? <ChevronRightIcon />}
              </button>
            </li>
          ) : null}

          {showFirstLast ? (
            <li className="insrcl-pagination__item">
              <button
                type="button"
                className="insrcl-pagination__button insrcl-pagination__button--nav"
                aria-label="Go to last page"
                disabled={isAtLastPage}
                onClick={() => goToPage(resolvedTotalPages)}
              >
                {lastLabel ?? <ChevronsRightIcon />}
              </button>
            </li>
          ) : null}
        </ul>

        {pageSizeInfoPosition === 'end' ? metaSection : null}
      </nav>
    );
  }
);

Pagination.displayName = 'Pagination';
