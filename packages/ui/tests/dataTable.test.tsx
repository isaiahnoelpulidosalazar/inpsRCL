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
});
