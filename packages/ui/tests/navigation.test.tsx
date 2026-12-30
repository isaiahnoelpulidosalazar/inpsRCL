import fs from 'node:fs';
import path from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  BreadcrumbItem,
  Breadcrumbs,
  Pagination,
  ThemeProvider,
  computePageCount,
  computePageRangeInfo,
  computePaginationRange,
} from '../src/index';

describe('Breadcrumbs component', () => {
  it('renders semantic nav/ordered-list structure, separators, and automatic aria-current="page"', () => {
    const navRef = createRef<HTMLElement>();
    const itemRef = createRef<HTMLAnchorElement>();

    render(
      <Breadcrumbs ref={navRef} size="lg" className="custom-breadcrumbs">
        <BreadcrumbItem ref={itemRef} href="/">
          Home
        </BreadcrumbItem>
        <BreadcrumbItem href="/docs">Documentation</BreadcrumbItem>
        <BreadcrumbItem>Navigation</BreadcrumbItem>
      </Breadcrumbs>
    );

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(navRef.current).toBe(nav);
    expect(nav).toHaveClass(
      'inpsrcl-breadcrumbs',
      'inpsrcl-breadcrumbs--size-lg',
      'custom-breadcrumbs'
    );

    const list = within(nav).getByRole('list');
    const listItems = within(list).getAllByRole('listitem');
    expect(listItems).toHaveLength(3);

    const homeLink = within(nav).getByRole('link', { name: 'Home' });
    expect(itemRef.current).toBe(homeLink);
    expect(homeLink).toHaveAttribute('href', '/');
    expect(homeLink).not.toHaveAttribute('aria-current');

    const docsLink = within(nav).getByRole('link', { name: 'Documentation' });
    expect(docsLink).toHaveAttribute('href', '/docs');

    const currentItem = within(nav).getByText('Navigation').closest('.inpsrcl-breadcrumbs__link');
    expect(currentItem).toHaveAttribute('aria-current', 'page');
  });

  it('supports declarative items prop, custom separator, and ellipsis truncation with expand-on-click', async () => {
    const user = userEvent.setup();
    const onExpand = vi.fn();

    render(
      <Breadcrumbs
        aria-label="File path"
        separator="/"
        maxItems={4}
        itemsBeforeCollapse={1}
        itemsAfterCollapse={2}
        onExpand={onExpand}
        items={[
          { label: 'Root', href: '/' },
          { label: 'Workspace', href: '/workspace' },
          { label: 'Packages', href: '/workspace/packages' },
          { label: 'UI', href: '/workspace/packages/ui' },
          { label: 'Navigation' },
        ]}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'File path' });
    expect(within(nav).getByRole('link', { name: 'Root' })).toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Workspace' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: 'Packages' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'UI' })).toBeInTheDocument();

    const current = within(nav).getByText('Navigation').closest('.inpsrcl-breadcrumbs__link');
    expect(current).toHaveAttribute('aria-current', 'page');

    const expandButton = within(nav).getByRole('button', { name: 'Show full breadcrumb path' });
    expect(expandButton).toHaveTextContent('…');

    await user.click(expandButton);
    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(within(nav).getByRole('link', { name: 'Workspace' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Packages' })).toBeInTheDocument();
    expect(
      within(nav).queryByRole('button', { name: 'Show full breadcrumb path' })
    ).not.toBeInTheDocument();
  });

  it('supports explicit isCurrent, disabled items, and button click handlers', async () => {
    const user = userEvent.setup();
    const onWorkspaceClick = vi.fn();
    const onDisabledClick = vi.fn();

    render(
      <Breadcrumbs>
        <Breadcrumbs.Item onClick={onWorkspaceClick}>Workspace</Breadcrumbs.Item>
        <Breadcrumbs.Item href="/archived" disabled={true} onClick={onDisabledClick}>
          Archived
        </Breadcrumbs.Item>
        <Breadcrumbs.Item href="/settings" isCurrent={true}>
          Settings
        </Breadcrumbs.Item>
      </Breadcrumbs>
    );

    const workspaceBtn = screen.getByRole('button', { name: 'Workspace' });
    await user.click(workspaceBtn);
    expect(onWorkspaceClick).toHaveBeenCalledTimes(1);

    const archived = screen.getByText('Archived').closest('.inpsrcl-breadcrumbs__link');
    expect(archived).toHaveAttribute('aria-disabled', 'true');
    expect(archived).not.toHaveAttribute('href');
    await user.click(archived!);
    expect(onDisabledClick).not.toHaveBeenCalled();

    const settingsLink = screen.getByRole('link', { name: 'Settings' });
    expect(settingsLink).toHaveAttribute('aria-current', 'page');
  });
});

describe('paginationUtils', () => {
  it('computes page counts, page range info, and fixed-slot ellipsis ranges', () => {
    expect(computePageCount(95, 10)).toBe(10);
    expect(computePageCount(0, 10)).toBe(0);

    expect(computePageRangeInfo(2, 10, 95)).toEqual({
      startItem: 11,
      endItem: 20,
      totalItems: 95,
      totalPages: 10,
      page: 2,
      pageSize: 10,
    });
    expect(computePageRangeInfo(10, 10, 95)).toEqual({
      startItem: 91,
      endItem: 95,
      totalItems: 95,
      totalPages: 10,
      page: 10,
      pageSize: 10,
    });
    expect(computePageRangeInfo(1, 10, 0)).toEqual({
      startItem: 0,
      endItem: 0,
      totalItems: 0,
      totalPages: 0,
      page: 1,
      pageSize: 10,
    });

    // Ellipsis on end when on page 1 of 10
    expect(
      computePaginationRange({ page: 1, totalPages: 10 }).map((i) => i.page ?? i.type)
    ).toEqual([1, 2, 3, 4, 5, 'end-ellipsis', 10]);

    // Ellipsis on both sides when on page 5 of 10
    expect(
      computePaginationRange({ page: 5, totalPages: 10 }).map((i) => i.page ?? i.type)
    ).toEqual([1, 'start-ellipsis', 4, 5, 6, 'end-ellipsis', 10]);

    // No ellipsis when totalPages fits cleanly (7 pages)
    expect(computePaginationRange({ page: 4, totalPages: 7 }).map((i) => i.page ?? i.type)).toEqual(
      [1, 2, 3, 4, 5, 6, 7]
    );
  });
});

describe('Pagination component', () => {
  it('renders ellipsis truncation, accessible aria-current="page", and prev/next navigation', async () => {
    const user = userEvent.setup();
    const navRef = createRef<HTMLElement>();
    const onPageChange = vi.fn();

    render(
      <Pagination
        ref={navRef}
        totalPages={12}
        defaultPage={6}
        onPageChange={onPageChange}
        showFirstLast={true}
        showPageSizeInfo={true}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(navRef.current).toBe(nav);
    expect(within(nav).getByText('Page 6 of 12')).toBeInTheDocument();

    const currentBtn = within(nav).getByRole('button', { current: 'page' });
    expect(currentBtn).toHaveTextContent('6');
    expect(currentBtn).toHaveAttribute('aria-label', 'Page 6');

    expect(nav.querySelectorAll('.inpsrcl-pagination__ellipsis')).toHaveLength(2);

    await user.click(within(nav).getByRole('button', { name: 'Go to next page' }));
    expect(onPageChange).toHaveBeenLastCalledWith(7);
    expect(within(nav).getByRole('button', { current: 'page' })).toHaveTextContent('7');
    expect(within(nav).getByText('Page 7 of 12')).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Go to last page' }));
    expect(onPageChange).toHaveBeenLastCalledWith(12);
    expect(within(nav).getByRole('button', { name: 'Go to next page' })).toBeDisabled();
    expect(within(nav).getByRole('button', { name: 'Go to last page' })).toBeDisabled();

    await user.click(within(nav).getByRole('button', { name: 'Go to first page' }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    expect(within(nav).getByRole('button', { name: 'Go to previous page' })).toBeDisabled();
    expect(within(nav).getByRole('button', { name: 'Go to first page' })).toBeDisabled();
  });

  it('displays item range page-size info, supports pageSize selector, and updates total pages', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    render(
      <Pagination
        totalItems={95}
        defaultPage={2}
        defaultPageSize={10}
        pageSizeOptions={[10, 25, 50]}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );

    expect(screen.getByText('Showing 11–20 of 95')).toBeInTheDocument();
    expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('2');

    const select = screen.getByLabelText('Rows per page');
    await user.selectOptions(select, '25');

    expect(onPageSizeChange).toHaveBeenCalledWith(25);
    expect(onPageChange).toHaveBeenCalledWith(1);
    expect(screen.getByText('Showing 1–25 of 95')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 4' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Page 5' })).not.toBeInTheDocument();
  });

  it('supports controlled page, zero items state, and disabled state', async () => {
    const user = userEvent.setup();

    function ControlledPagination() {
      const [page, setPage] = useState(1);
      return (
        <Pagination
          page={page}
          onPageChange={setPage}
          totalItems={45}
          pageSize={15}
          formatPageSizeInfo={(info) => `${info.startItem}-${info.endItem} / ${info.totalItems}`}
        />
      );
    }

    const { rerender } = render(<ControlledPagination />);
    expect(screen.getByText('1-15 / 45')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(screen.getByText('31-45 / 45')).toBeInTheDocument();
    expect(screen.getByRole('button', { current: 'page' })).toHaveTextContent('3');

    rerender(<Pagination totalItems={0} pageSize={10} />);
    expect(screen.getByText('Showing 0 of 0')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 1' })).toBeDisabled();
    expect(screen.queryByRole('button', { current: 'page' })).not.toBeInTheDocument();

    rerender(<Pagination totalPages={5} defaultPage={2} disabled={true} />);
    expect(screen.getByRole('button', { name: 'Page 1' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Go to next page' })).toBeDisabled();
  });

  it('defines motion-token interactive transitions and reduced-motion safeguards in Navigation.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Breadcrumbs>
          <BreadcrumbItem href="/">Root</BreadcrumbItem>
          <BreadcrumbItem>Settings</BreadcrumbItem>
        </Breadcrumbs>
        <Pagination variant="filled" totalPages={4} defaultPage={2} pageSizeOptions={[10, 20]} />
      </ThemeProvider>
    );

    const pagination = screen.getByRole('navigation', { name: 'Pagination' });
    expect(pagination).toHaveClass('inpsrcl-pagination--filled');
    expect(pagination.closest('[data-inpsrcl-theme]')).toHaveAttribute(
      'data-inpsrcl-theme',
      'dark'
    );
    expect(pagination.closest('[data-inpsrcl-reduced-motion]')).toHaveAttribute(
      'data-inpsrcl-reduced-motion',
      'reduce'
    );

    const navigationCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/Navigation/Navigation.css'),
      'utf8'
    );
    expect(navigationCss).toContain('--inpsrcl-motion-duration-fast');
    expect(navigationCss).toContain('--inpsrcl-motion-easing-standard');
    expect(navigationCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(navigationCss).toContain('.inpsrcl-pagination__page-size-select');
    expect(navigationCss).toContain(
      "[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-pagination__button"
    );
    expect(navigationCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
