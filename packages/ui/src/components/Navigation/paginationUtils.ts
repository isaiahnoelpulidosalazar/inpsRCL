export type PaginationItemType = 'page' | 'start-ellipsis' | 'end-ellipsis';

export interface PaginationRangeItem {
  type: PaginationItemType;
  page?: number;
  key: string;
}

export interface ComputePaginationRangeInput {
  /** Current 1-based page number. */
  page: number;
  /** Total number of pages (>= 1). */
  totalPages: number;
  /** Number of sibling pages displayed on each side of the current page. Defaults to `1`. */
  siblingCount?: number;
  /** Number of boundary pages always displayed at the start and end. Defaults to `1`. */
  boundaryCount?: number;
}

export interface PageRangeInfo {
  /** 1-based index of the first item on the current page (`0` when `totalItems === 0`). */
  startItem: number;
  /** 1-based index of the last item on the current page (`0` when `totalItems === 0`). */
  endItem: number;
  /** Total number of items across all pages. */
  totalItems: number;
  /** Total number of pages (`0` when `totalItems === 0`). */
  totalPages: number;
  /** Current 1-based clamped page number. */
  page: number;
  /** Number of items per page. */
  pageSize: number;
}

function createInclusiveRange(start: number, end: number): number[] {
  if (end < start) {
    return [];
  }
  const length = end - start + 1;
  return Array.from({ length }, (_, index) => start + index);
}

export function computePageCount(totalItems: number, pageSize: number): number {
  if (!Number.isFinite(totalItems) || totalItems <= 0) {
    return 0;
  }
  const safePageSize = Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 10;
  return Math.ceil(totalItems / safePageSize);
}

export function computePageRangeInfo(
  page: number,
  pageSize: number,
  totalItems: number
): PageRangeInfo {
  const safePageSize = Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 10;
  const safeTotalItems = Number.isFinite(totalItems) && totalItems > 0 ? Math.floor(totalItems) : 0;

  if (safeTotalItems === 0) {
    return {
      startItem: 0,
      endItem: 0,
      totalItems: 0,
      totalPages: 0,
      page: 1,
      pageSize: safePageSize,
    };
  }

  const totalPages = Math.ceil(safeTotalItems / safePageSize);
  const clampedPage = Math.min(Math.max(1, Math.floor(page)), totalPages);
  const startItem = (clampedPage - 1) * safePageSize + 1;
  const endItem = Math.min(clampedPage * safePageSize, safeTotalItems);

  return {
    startItem,
    endItem,
    totalItems: safeTotalItems,
    totalPages,
    page: clampedPage,
    pageSize: safePageSize,
  };
}

export function computePaginationRange(
  input: ComputePaginationRangeInput
): PaginationRangeItem[] {
  const totalPages = Math.max(1, Math.floor(input.totalPages));
  const siblingCount = Math.max(0, Math.floor(input.siblingCount ?? 1));
  const boundaryCount = Math.max(0, Math.floor(input.boundaryCount ?? 1));
  const currentPage = Math.min(Math.max(1, Math.floor(input.page)), totalPages);

  const startPages = createInclusiveRange(1, Math.min(boundaryCount, totalPages));
  const endPages = createInclusiveRange(
    Math.max(totalPages - boundaryCount + 1, boundaryCount + 1),
    totalPages
  );

  const siblingsStart = Math.max(
    Math.min(currentPage - siblingCount, totalPages - boundaryCount - siblingCount * 2 - 1),
    boundaryCount + 2
  );

  const siblingsEnd = Math.min(
    Math.max(currentPage + siblingCount, boundaryCount + siblingCount * 2 + 2),
    endPages.length > 0 ? endPages[0] - 2 : totalPages - 1
  );

  const tokens: Array<number | 'start-ellipsis' | 'end-ellipsis'> = [...startPages];

  if (siblingsStart > boundaryCount + 2) {
    tokens.push('start-ellipsis');
  } else if (boundaryCount + 1 < totalPages - boundaryCount) {
    tokens.push(boundaryCount + 1);
  }

  tokens.push(...createInclusiveRange(siblingsStart, siblingsEnd));

  if (siblingsEnd < totalPages - boundaryCount - 1) {
    tokens.push('end-ellipsis');
  } else if (totalPages - boundaryCount > boundaryCount) {
    tokens.push(totalPages - boundaryCount);
  }

  tokens.push(...endPages);

  // Deduplicate adjacent or overlapping numeric items when boundaryCount is 0 or small totalPages.
  const result: PaginationRangeItem[] = [];
  const seenPages = new Set<number>();

  for (const token of tokens) {
    if (token === 'start-ellipsis' || token === 'end-ellipsis') {
      result.push({ type: token, key: token });
      continue;
    }

    if (token >= 1 && token <= totalPages && !seenPages.has(token)) {
      seenPages.add(token);
      result.push({ type: 'page', page: token, key: `page-${token}` });
    }
  }

  return result;
}
