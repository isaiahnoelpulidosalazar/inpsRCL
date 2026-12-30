import { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Code,
  DataTable,
  Stack,
  Text,
  ThemeProvider,
  type DataTableColumn,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

interface UserRecord {
  id: string;
  name: string;
  role: 'Owner' | 'Maintainer' | 'Contributor';
  status: 'active' | 'invited' | 'suspended';
  commits: number;
}

const SAMPLE_USERS: UserRecord[] = [
  { id: 'u-1', name: 'Ada Lovelace', role: 'Owner', status: 'active', commits: 142 },
  { id: 'u-2', name: 'Grace Hopper', role: 'Maintainer', status: 'active', commits: 118 },
  { id: 'u-3', name: 'Alan Turing', role: 'Maintainer', status: 'active', commits: 96 },
  { id: 'u-4', name: 'Margaret Hamilton', role: 'Owner', status: 'active', commits: 164 },
  { id: 'u-5', name: 'Barbara Liskov', role: 'Contributor', status: 'invited', commits: 38 },
  { id: 'u-6', name: 'Donald Knuth', role: 'Contributor', status: 'active', commits: 74 },
  { id: 'u-7', name: 'Linus Torvalds', role: 'Maintainer', status: 'suspended', commits: 210 },
];

const USER_COLUMNS: DataTableColumn<UserRecord>[] = [
  {
    id: 'name',
    header: 'Member',
    accessorKey: 'name',
    sortable: true,
    filterable: true,
    resizable: true,
    minWidth: 160,
  },
  {
    id: 'role',
    header: 'Role',
    accessorKey: 'role',
    sortable: true,
    filterable: true,
    resizable: true,
  },
  {
    id: 'status',
    header: 'Status',
    accessorKey: 'status',
    sortable: true,
    filterable: true,
    cell: ({ value }) => {
      const status = String(value) as UserRecord['status'];
      const tone = status === 'active' ? 'success' : status === 'invited' ? 'info' : 'danger';
      return (
        <Badge tone={tone} variant="subtle" dot>
          {status}
        </Badge>
      );
    },
  },
  {
    id: 'commits',
    header: 'Commits',
    accessorKey: 'commits',
    align: 'right',
    sortable: true,
    footer: () => (
      <Text size="xs" weight="semibold">
        Total: {SAMPLE_USERS.reduce((sum, item) => sum + item.commits, 0)}
      </Text>
    ),
  },
];

const meta: Meta<typeof DataTable> = {
  title: 'Components/DataTable',
  component: DataTable,
  tags: ['autodocs'],
  decorators: [
    (Story, context) => (
      <ThemeProvider applyToRoot={false}>
        <Box p="4" bg="bg" color="text">
          {Story(context.args, context)}
        </Box>
      </ThemeProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Typed DataTable supporting multi-column sorting, global search, per-column filtering, row selection, bulk actions, column resizing, sticky headers, and pagination.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const FullFeaturedUsersTable: Story = {
  render: () => (
    <DataTable<UserRecord>
      data={SAMPLE_USERS}
      columns={USER_COLUMNS}
      rowKey="id"
      caption="Engineering Contributors"
      sortable
      multiSort
      searchable
      columnFiltering
      selectable
      selectionMode="multiple"
      columnResizing
      stickyHeader
      maxHeight={360}
      paginated
      defaultPageSize={5}
      pageSizeOptions={[5, 10]}
      bulkActions={({ selectedCount, selectedRows, clearSelection }) => (
        <Stack direction="horizontal" align="center" gap="2">
          <Text size="xs" muted>
            Active in selection: {selectedRows.filter((row) => row.status === 'active').length}/
            {selectedCount}
          </Text>
          <Button size="xs" variant="outline" onClick={clearSelection}>
            Export Selected
          </Button>
        </Stack>
      )}
    />
  ),
};

function SingleSelectionStripedDemo() {
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>(['u-2']);

  return (
    <Stack gap="3">
      <DataTable<UserRecord>
        data={SAMPLE_USERS.slice(0, 4)}
        columns={USER_COLUMNS}
        rowKey="id"
        variant="striped"
        size="sm"
        selectable
        selectionMode="single"
        selectOnRowClick
        selectedRowKeys={selectedKeys}
        onSelectionChange={(keys) => setSelectedKeys(keys)}
      />
      <Text size="sm" muted>
        Selected key: <Code>{selectedKeys[0] ?? 'none'}</Code>
      </Text>
    </Stack>
  );
}

export const SingleSelectionStriped: Story = {
  render: () => <SingleSelectionStripedDemo />,
};

function LoadingAndEmptyStatesDemo() {
  const [loading, setLoading] = useState(true);

  return (
    <Stack gap="3">
      <Stack direction="horizontal" gap="2">
        <Button size="sm" variant="outline" onClick={() => setLoading((v) => !v)}>
          {loading ? 'Show Empty State' : 'Show Loading Skeleton'}
        </Button>
      </Stack>
      <DataTable<UserRecord>
        data={[]}
        columns={USER_COLUMNS}
        rowKey="id"
        loading={loading}
        loadingRows={4}
        emptyTitle="No matching contributors"
        emptyDescription="Try clearing active filters or inviting new workspace members."
      />
    </Stack>
  );
}

export const LoadingAndEmptyStates: Story = {
  render: () => <LoadingAndEmptyStatesDemo />,
};
