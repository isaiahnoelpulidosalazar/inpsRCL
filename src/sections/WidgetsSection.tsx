import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Code,
  DataTable,
  DatePicker,
  DateRangePicker,
  FileDropzone,
  FormField,
  Heading,
  Stack,
  Text,
  formatFileSize,
  schema,
  useToast,
  type DataTableColumn,
  type DateRangeValue,
} from 'inpsrcl';

interface ComponentMetricRow {
  id: string;
  component: string;
  category: 'Primitives' | 'Forms' | 'Overlays' | 'Navigation' | 'Widgets';
  gzipKb: number;
  ariaRole: string;
  status: 'stable' | 'verified';
}

const COMPONENT_CATALOG: ComponentMetricRow[] = [
  {
    id: 'c-1',
    component: 'ThemeProvider',
    category: 'Primitives',
    gzipKb: 2.6,
    ariaRole: 'data-inpsrcl-theme',
    status: 'verified',
  },
  {
    id: 'c-2',
    component: 'Button & IconButton',
    category: 'Primitives',
    gzipKb: 1.0,
    ariaRole: 'button',
    status: 'verified',
  },
  {
    id: 'c-3',
    component: 'Select & Combobox',
    category: 'Forms',
    gzipKb: 4.3,
    ariaRole: 'combobox / listbox',
    status: 'verified',
  },
  {
    id: 'c-4',
    component: 'useForm & Schema',
    category: 'Forms',
    gzipKb: 3.1,
    ariaRole: 'aria-invalid',
    status: 'verified',
  },
  {
    id: 'c-5',
    component: 'Modal & Drawer',
    category: 'Overlays',
    gzipKb: 3.7,
    ariaRole: 'dialog / alertdialog',
    status: 'verified',
  },
  {
    id: 'c-6',
    component: 'DropdownMenu',
    category: 'Overlays',
    gzipKb: 3.2,
    ariaRole: 'menu / menuitem',
    status: 'stable',
  },
  {
    id: 'c-7',
    component: 'Tabs & Accordion',
    category: 'Navigation',
    gzipKb: 2.8,
    ariaRole: 'tablist / region',
    status: 'verified',
  },
  {
    id: 'c-8',
    component: 'DataTable',
    category: 'Widgets',
    gzipKb: 10.6,
    ariaRole: 'table / columnheader',
    status: 'verified',
  },
  {
    id: 'c-9',
    component: 'DatePicker & Range',
    category: 'Widgets',
    gzipKb: 6.4,
    ariaRole: 'grid / spinbutton',
    status: 'verified',
  },
  {
    id: 'c-10',
    component: 'FileDropzone',
    category: 'Widgets',
    gzipKb: 4.1,
    ariaRole: 'button / alert',
    status: 'verified',
  },
];

const TABLE_COLUMNS: DataTableColumn<ComponentMetricRow>[] = [
  {
    id: 'component',
    header: 'Module',
    accessorKey: 'component',
    sortable: true,
    filterable: true,
    resizable: true,
    minWidth: 160,
  },
  {
    id: 'category',
    header: 'Category',
    accessorKey: 'category',
    sortable: true,
    filterable: true,
    resizable: true,
  },
  {
    id: 'ariaRole',
    header: 'WAI-ARIA Semantics',
    accessorKey: 'ariaRole',
    sortable: true,
    cell: ({ value }) => <Code size="xs">{String(value)}</Code>,
  },
  {
    id: 'status',
    header: 'Audit',
    accessorKey: 'status',
    sortable: true,
    cell: ({ value }) => (
      <Badge tone={value === 'verified' ? 'success' : 'info'} variant="subtle" dot>
        {String(value)}
      </Badge>
    ),
  },
  {
    id: 'gzipKb',
    header: 'Tree-Shaken (kB)',
    accessorKey: 'gzipKb',
    align: 'right',
    sortable: true,
    cell: ({ value }) => <span className="font-mono tabular-nums">{Number(value).toFixed(1)}</span>,
  },
];

const dropzoneFileSchema = schema
  .file({
    accept: 'image/*,.json,.md,.txt',
    maxSize: 2 * 1024 * 1024,
  })
  .refine(
    (file) => (!file.name.includes(' ') ? true : 'Filenames cannot contain spaces.'),
    'Invalid filename.'
  );

export function WidgetsSection() {
  const { toast } = useToast();
  const [tableLoading, setTableLoading] = useState(false);
  const [targetDate, setTargetDate] = useState<string | null>('2026-12-10');
  const [sprintRange, setSprintRange] = useState<DateRangeValue>({
    start: '2026-12-01',
    end: '2026-12-14',
  });
  const [files, setFiles] = useState<File[]>([]);

  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);

  return (
    <section id="widgets" aria-labelledby="widgets-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading level={2} size="2xl" id="widgets-heading">
            Data Grid, Calendars &amp; File Uploader
          </Heading>
          <Text size="sm" muted>
            Complex interactive widgets: typed <Code>DataTable</Code>, <Code>DatePicker</Code>,{' '}
            <Code>DateRangePicker</Code>, and schema-guarded <Code>FileDropzone</Code>.
          </Text>
        </div>
        <Button size="sm" variant="outline" onClick={() => setTableLoading((prev) => !prev)}>
          {tableLoading ? 'Show Table Rows' : 'Preview Table Skeleton'}
        </Button>
      </div>

      <Card variant="outlined" padding="md">
        <Card.Header>
          <Heading level={3} size="lg">
            inpsrcl Exported Module Audit Table
          </Heading>
        </Card.Header>
        <Card.Body>
          <DataTable<ComponentMetricRow>
            data={COMPONENT_CATALOG}
            columns={TABLE_COLUMNS}
            rowKey="id"
            caption="inpsrcl modules with tree-shaken gzip sizes"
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
            loading={tableLoading}
            bulkActions={({ selectedCount, selectedRows, clearSelection }) => (
              <Stack direction="horizontal" align="center" gap="2">
                <Text size="xs" muted className="tabular-nums">
                  {selectedCount} module{selectedCount === 1 ? '' : 's'} selected (
                  {selectedRows.reduce((sum, r) => sum + r.gzipKb, 0).toFixed(1)} kB gzip)
                </Text>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    toast.info({
                      title: 'Copied module audit JSON',
                      description: `Selected ${selectedCount} inpsrcl module entries.`,
                    });
                    clearSelection();
                  }}
                >
                  Export Audit
                </Button>
              </Stack>
            )}
          />
        </Card.Body>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              DatePicker &amp; DateRangePicker
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              <FormField
                label="Target Release Date"
                hint="Weekends disabled via isDateDisabled callback"
              >
                <DatePicker
                  value={targetDate}
                  onValueChange={setTargetDate}
                  isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
                  displayFormat="medium"
                  clearable
                  fullWidth
                />
              </FormField>

              <FormField label="Release Freeze Window (2-Month Grid)">
                <DateRangePicker
                  value={sprintRange}
                  onValueChange={setSprintRange}
                  numberOfMonths={2}
                  clearable
                  fullWidth
                />
              </FormField>

              <Text size="xs" muted className="tabular-nums">
                Target: <Code>{targetDate ?? 'none'}</Code> · Window:{' '}
                <Code>{sprintRange.start ?? 'none'}</Code> →{' '}
                <Code>{sprintRange.end ?? 'none'}</Code>
              </Text>
            </Stack>
          </Card.Body>
        </Card>

        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              Schema-Validated FileDropzone
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              <FileDropzone
                files={files}
                onFilesChange={setFiles}
                accept="image/*,.json,.md,.txt"
                maxSize={2 * 1024 * 1024}
                maxFiles={4}
                fileSchema={dropzoneFileSchema}
                title="Drop release assets or click to browse"
                description="Validated by fileSchema: images, JSON, Markdown, or text <= 2 MB without spaces in filenames."
              />

              <Text size="xs" muted className="tabular-nums">
                Attached: <Code>{files.length}</Code> files · Total size:{' '}
                <Code>{formatFileSize(totalBytes)}</Code>
              </Text>
            </Stack>
          </Card.Body>
        </Card>
      </div>
    </section>
  );
}
