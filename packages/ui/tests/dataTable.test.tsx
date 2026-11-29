import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type DataTableColumn } from '../src/index';

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Editor' | 'Viewer';
  active: boolean;
  projects: number;
  notes?: string | null;
}

const SAMPLE_USERS: UserRow[] = [
  {
    id: 'u1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    role: 'Admin',
    active: true,
    projects: 12,
    notes: null,
  },
  {
    id: 'u2',
    name: 'Grace Hopper',
    email: 'grace@example.com',
    role: 'Editor',
    active: false,
    projects: 7,
    notes: 'Compiler lead',
  },
];

describe('DataTable component', () => {
  it('renders generic typed columns, accessorKey, accessorFn, custom cell renderers, footer, and caption', () => {
    const wrapperRef = createRef<HTMLDivElement>();

    const columns: DataTableColumn<UserRow>[] = [
      {
        id: 'name',
        header: 'Member',
        accessorKey: 'name',
        width: 200,
        truncate: true,
        footer: 'Total',
      },
      {
        id: 'role',
        header: 'Role',
        accessorFn: (row) => `${row.role} (${row.active ? 'Active' : 'Inactive'})`,
      },
      {
        id: 'projects',
        header: 'Projects',
        accessorKey: 'projects',
        align: 'right',
        cell: ({ value, row }) => (
          <span data-testid={`projects-${row.id}`}>{String(value)} repos</span>
        ),
        footer: () => '19',
      },
      {
        id: 'notes',
        header: 'Notes',
        accessorKey: 'notes',
      },
      {
        id: 'internal-secret',
        header: 'Secret',
        accessorKey: 'id',
        hidden: true,
      },
    ];

    render(
      <DataTable<UserRow>
        ref={wrapperRef}
        data={SAMPLE_USERS}
        columns={columns}
        rowKey="id"
        caption="Team Directory"
        aria-label="Workspace members"
        variant="striped"
        size="sm"
        stickyHeader={true}
        maxHeight={320}
        emptyCellFallback="—"
        className="custom-table-wrap"
      />
    );

    expect(wrapperRef.current).toHaveClass(
      'insrcl-data-table',
      'insrcl-data-table--striped',
      'insrcl-data-table--size-sm',
      'insrcl-data-table--sticky-header',
      'custom-table-wrap'
    );
    expect(wrapperRef.current).toHaveStyle({ maxHeight: '320px' });

    const table = screen.getByRole('table', { name: 'Workspace members' });
    expect(within(table).getByText('Team Directory')).toBeInTheDocument();

    // Hidden column omitted
    expect(within(table).queryByRole('columnheader', { name: 'Secret' })).not.toBeInTheDocument();
    const memberHeader = within(table).getByRole('columnheader', { name: 'Member' });
    expect(memberHeader).toHaveStyle({ width: '200px' });

    const projectsHeader = within(table).getByRole('columnheader', { name: 'Projects' });
    expect(projectsHeader).toHaveClass('insrcl-data-table__cell--align-right');

    // Values & custom renderers
    expect(within(table).getByText('Ada Lovelace')).toBeInTheDocument();
    expect(within(table).getByText('Admin (Active)')).toBeInTheDocument();
    expect(within(table).getByText('Editor (Inactive)')).toBeInTheDocument();
    expect(within(table).getByTestId('projects-u1')).toHaveTextContent('12 repos');
    expect(within(table).getByTestId('projects-u2')).toHaveTextContent('7 repos');
    expect(within(table).getByText('—')).toBeInTheDocument();
    expect(within(table).getByText('Compiler lead')).toBeInTheDocument();

    // Footer
    expect(within(table).getByText('Total')).toBeInTheDocument();
    expect(within(table).getByText('19')).toBeInTheDocument();
  });

  it('renders default and custom empty states when data is empty and not loading', () => {
    const columns: DataTableColumn<UserRow>[] = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      { id: 'email', header: 'Email', accessorKey: 'email' },
    ];

    const { rerender } = render(
      <DataTable<UserRow>
        data={[]}
        columns={columns}
        emptyTitle="No members found"
        emptyDescription="Invite a teammate to populate this workspace."
      />
    );

    const table = screen.getByRole('table');
    expect(table).not.toHaveAttribute('aria-busy');
    const emptyCell = screen.getByText('No members found').closest('td');
    expect(emptyCell).toHaveAttribute('colspan', '2');
    expect(screen.getByText('Invite a teammate to populate this workspace.')).toBeInTheDocument();

    rerender(
      <DataTable<UserRow>
        data={[]}
        columns={columns}
        emptyState={<div data-testid="custom-empty">Zero rows matched filter</div>}
      />
    );

    expect(screen.getByTestId('custom-empty')).toHaveTextContent('Zero rows matched filter');
    expect(screen.queryByText('No members found')).not.toBeInTheDocument();
  });

  it('renders skeleton loading rows when empty, custom loadingState, and non-blocking refresh state with existing data', () => {
    const columns: DataTableColumn<UserRow>[] = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      { id: 'email', header: 'Email', accessorKey: 'email' },
      { id: 'role', header: 'Role', accessorKey: 'role' },
    ];

    const { rerender } = render(
      <DataTable<UserRow>
        data={[]}
        columns={columns}
        loading={true}
        loadingRows={3}
        loadingLabel="Fetching team members..."
      />
    );

    const table = screen.getByRole('table');
    expect(table).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Fetching team members...');
    expect(table.querySelectorAll('tbody tr.insrcl-data-table__row--loading')).toHaveLength(3);
    expect(screen.queryByText('No data available')).not.toBeInTheDocument();

    // Custom loadingState when empty
    rerender(
      <DataTable<UserRow>
        data={[]}
        columns={columns}
        loading={true}
        loadingState={<div data-testid="custom-loader">Loading rows...</div>}
      />
    );
    expect(screen.getByTestId('custom-loader')).toBeInTheDocument();

    // Refreshing while existing rows are still visible
    rerender(
      <DataTable<UserRow>
        data={SAMPLE_USERS}
        columns={columns}
        rowKey={(row) => row.id}
        loading={true}
      />
    );
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
  });

  it('supports interactive onRowClick via pointer and Enter/Space keyboard activation', async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();

    const columns: DataTableColumn<UserRow>[] = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      {
        id: 'action',
        header: 'Action',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            Inspect {row.name}
          </button>
        ),
      },
    ];

    render(
      <DataTable<UserRow>
        data={SAMPLE_USERS}
        columns={columns}
        rowKey="id"
        onRowClick={onRowClick}
        rowClassName={(row) => (row.active ? 'row-active' : undefined)}
      />
    );

    const rows = screen.getAllByRole('row');
    // rows[0] is header row, rows[1] is Ada, rows[2] is Grace
    const adaRow = rows[1];
    const graceRow = rows[2];

    expect(adaRow).toHaveClass('insrcl-data-table__row--interactive', 'row-active');
    expect(adaRow).toHaveAttribute('tabindex', '0');

    await user.click(adaRow);
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0]?.[0]).toEqual(SAMPLE_USERS[0]);
    expect(onRowClick.mock.calls[0]?.[1]).toBe(0);

    // Keyboard activation on row
    graceRow.focus();
    fireEvent.keyDown(graceRow, { key: 'Enter' });
    expect(onRowClick).toHaveBeenCalledTimes(2);
    expect(onRowClick.mock.calls[1]?.[0]).toEqual(SAMPLE_USERS[1]);

    // Clicking nested button with stopPropagation does not fire onRowClick
    await user.click(screen.getByRole('button', { name: 'Inspect Ada Lovelace' }));
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });

  it('supports single-column sorting cycling asc -> desc -> none with aria-sort and custom sortFn', async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();

    const rows: UserRow[] = [
      { id: '1', name: 'Charlie', email: 'c@ex.com', role: 'Viewer', active: true, projects: 2 },
      { id: '2', name: 'Alice', email: 'a@ex.com', role: 'Admin', active: true, projects: 15 },
      { id: '3', name: 'Bob', email: 'b@ex.com', role: 'Editor', active: false, projects: 8 },
    ];

    const columns: DataTableColumn<UserRow>[] = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      { id: 'projects', header: 'Projects', accessorKey: 'projects' },
      { id: 'email', header: 'Email', accessorKey: 'email', sortable: false },
    ];

    render(
      <DataTable<UserRow>
        data={rows}
        columns={columns}
        rowKey="id"
        sortable={true}
        onSortChange={onSortChange}
      />
    );

    const nameHeader = screen.getByRole('columnheader', { name: 'Name' });
    const projectsHeader = screen.getByRole('columnheader', { name: 'Projects' });
    const emailHeader = screen.getByRole('columnheader', { name: 'Email' });

    expect(nameHeader).toHaveAttribute('aria-sort', 'none');
    expect(projectsHeader).toHaveAttribute('aria-sort', 'none');
    expect(emailHeader).not.toHaveAttribute('aria-sort');

    const getOrder = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0].textContent);

    expect(getOrder()).toEqual(['Charlie', 'Alice', 'Bob']);

    // Click Name -> ascending
    await user.click(within(nameHeader).getByRole('button', { name: 'Name' }));
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'name', direction: 'asc' }]);
    expect(getOrder()).toEqual(['Alice', 'Bob', 'Charlie']);

    // Click Name -> descending
    await user.click(within(nameHeader).getByRole('button', { name: 'Name' }));
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'name', direction: 'desc' }]);
    expect(getOrder()).toEqual(['Charlie', 'Bob', 'Alice']);

    // Click Name -> none (restores original order)
    await user.click(within(nameHeader).getByRole('button', { name: 'Name' }));
    expect(nameHeader).toHaveAttribute('aria-sort', 'none');
    expect(onSortChange).toHaveBeenLastCalledWith([]);
    expect(getOrder()).toEqual(['Charlie', 'Alice', 'Bob']);

    // Numeric sorting on Projects
    await user.click(within(projectsHeader).getByRole('button', { name: 'Projects' }));
    expect(projectsHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(getOrder()).toEqual(['Charlie', 'Bob', 'Alice']);
  });

  it('supports multi-column sorting with tie-breaking and priority indicators', async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();

    interface TaskRow {
      id: string;
      team: string;
      priority: number;
      title: string;
    }

    const tasks: TaskRow[] = [
      { id: 't1', team: 'Core', priority: 3, title: 'Audit logs' },
      { id: 't2', team: 'API', priority: 2, title: 'Rate limit' },
      { id: 't3', team: 'Core', priority: 1, title: 'Token refresh' },
      { id: 't4', team: 'API', priority: 1, title: 'Auth guard' },
    ];

    const columns: DataTableColumn<TaskRow>[] = [
      { id: 'team', header: 'Team', accessorKey: 'team' },
      { id: 'priority', header: 'Priority', accessorKey: 'priority' },
      { id: 'title', header: 'Title', accessorKey: 'title' },
    ];

    render(
      <DataTable<TaskRow>
        data={tasks}
        columns={columns}
        rowKey="id"
        sortable={true}
        multiSort={true}
        onSortChange={onSortChange}
      />
    );

    const getTitles = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[2].textContent);

    const teamBtn = screen.getByRole('button', { name: 'Team' });
    const priorityBtn = screen.getByRole('button', { name: 'Priority' });

    // Sort by Team asc, then Priority asc
    await user.click(teamBtn);
    await user.click(priorityBtn);

    expect(onSortChange).toHaveBeenLastCalledWith([
      { id: 'team', direction: 'asc' },
      { id: 'priority', direction: 'asc' },
    ]);
    expect(getTitles()).toEqual(['Auth guard', 'Rate limit', 'Token refresh', 'Audit logs']);

    // Priority indicators 1 and 2 rendered on multi-sorted headers
    expect(teamBtn.querySelector('.insrcl-data-table__sort-priority')).toHaveTextContent('1');
    expect(priorityBtn.querySelector('.insrcl-data-table__sort-priority')).toHaveTextContent('2');

    // Cycle Priority to desc while keeping Team asc
    await user.click(priorityBtn);
    expect(onSortChange).toHaveBeenLastCalledWith([
      { id: 'team', direction: 'asc' },
      { id: 'priority', direction: 'desc' },
    ]);
    expect(getTitles()).toEqual(['Rate limit', 'Auth guard', 'Audit logs', 'Token refresh']);

    // Cycle Priority to none -> only Team asc remains
    await user.click(priorityBtn);
    expect(onSortChange).toHaveBeenLastCalledWith([{ id: 'team', direction: 'asc' }]);
  });

  it('supports global search filtering, per-column search filtering, and clearing', async () => {
    const user = userEvent.setup();
    const onGlobalFilterChange = vi.fn();
    const onColumnFiltersChange = vi.fn();

    const rows: UserRow[] = [
      {
        id: '1',
        name: 'Ada Lovelace',
        email: 'ada@eng.dev',
        role: 'Admin',
        active: true,
        projects: 12,
      },
      {
        id: '2',
        name: 'Grace Hopper',
        email: 'grace@ops.dev',
        role: 'Editor',
        active: true,
        projects: 7,
      },
      {
        id: '3',
        name: 'Alan Turing',
        email: 'alan@eng.dev',
        role: 'Admin',
        active: false,
        projects: 9,
      },
    ];

    const columns: DataTableColumn<UserRow>[] = [
      { id: 'name', header: 'Name', accessorKey: 'name' },
      { id: 'email', header: 'Email', accessorKey: 'email' },
      { id: 'role', header: 'Role', accessorKey: 'role' },
      { id: 'projects', header: 'Projects', accessorKey: 'projects', filterable: false },
    ];

    render(
      <DataTable<UserRow>
        data={rows}
        columns={columns}
        rowKey="id"
        searchable={true}
        searchPlaceholder="Search members..."
        columnFiltering={true}
        onGlobalFilterChange={onGlobalFilterChange}
        onColumnFiltersChange={onColumnFiltersChange}
      />
    );

    // Projects has filterable: false so it does not render a column filter input
    expect(screen.queryByLabelText('Filter Projects')).not.toBeInTheDocument();

    const globalInput = screen.getByLabelText('Search table');
    await user.type(globalInput, 'eng.dev');
    expect(onGlobalFilterChange).toHaveBeenLastCalledWith('eng.dev');
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('Alan Turing')).toBeInTheDocument();
    expect(screen.queryByText('Grace Hopper')).not.toBeInTheDocument();

    // Combine with column filter on Name
    const nameFilterInput = screen.getByLabelText('Filter Name');
    await user.type(nameFilterInput, 'Alan');
    expect(onColumnFiltersChange).toHaveBeenLastCalledWith({ name: 'Alan' });
    expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument();
    expect(screen.getByText('Alan Turing')).toBeInTheDocument();

    // Non-matching query displays empty state
    await user.type(nameFilterInput, 'xyz');
    expect(screen.getByText('No matching results')).toBeInTheDocument();

    // Clear column filter & click global clear button
    await user.clear(nameFilterInput);
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(globalInput).toHaveValue('');
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
    expect(screen.getByText('Alan Turing')).toBeInTheDocument();
  });
});
