import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  Checkbox,
  CheckboxGroup,
  Code,
  Combobox,
  FormField,
  Heading,
  Input,
  MultiSelect,
  NumberInput,
  RadioGroup,
  RadioItem,
  RangeSlider,
  Select,
  Slider,
  Stack,
  Switch,
  Text,
  Textarea,
  schema,
  useForm,
  useToast,
} from 'inpsrcl';

const TOOLING_OPTIONS = [
  { value: 'react', label: 'React 19', keywords: ['ui', 'jsx'] },
  { value: 'typescript', label: 'TypeScript 6', keywords: ['types'] },
  { value: 'vite', label: 'Vite 8', keywords: ['bundler'] },
  { value: 'vitest', label: 'Vitest Coverage', keywords: ['test'] },
  { value: 'storybook', label: 'Storybook 8', keywords: ['docs'] },
];

const PACKAGE_ACCESS_OPTIONS = [
  { value: 'public', label: 'Public Registry', description: 'Published openly on npmjs.com' },
  { value: 'restricted', label: 'Scoped Private', description: 'Organization-only registry' },
];

const releaseRequestSchema = schema
  .object({
    packageName: schema.string({
      trim: true,
      minLength: 3,
      pattern: /^[a-z0-9-]+$/,
      messages: {
        pattern: 'Use lowercase alphanumeric characters and hyphens only.',
      },
    }),
    maintainerEmail: schema.string({ trim: true, email: true }),
    targetSeats: schema.number({ coerce: true, integer: true, min: 1, max: 500 }),
    tier: schema.enum(['oss', 'team', 'enterprise']),
    confirmChecklist: schema.boolean({ mustBeTrue: true }),
  })
  .refine((vals) =>
    vals.packageName === 'reserved' ? 'Package slug "reserved" is unavailable.' : true
  );

export function FormsSection() {
  const { toast } = useToast();

  // Left-column interactive controls state
  const [slug, setSlug] = useState('inpsrcl');
  const [releaseNotes, setReleaseNotes] = useState(
    'Zero-runtime-dependency component suite with shared schema validation.'
  );
  const allModules = ['tokens', 'forms', 'overlays', 'widgets'];
  const [selectedModules, setSelectedModules] = useState<string[]>(['tokens', 'forms']);
  const [accessMode, setAccessMode] = useState('public');
  const [primaryTool, setPrimaryTool] = useState('typescript');
  const [multiStack, setMultiStack] = useState<string[]>(['react', 'vitest']);
  const [releaseChannel, setReleaseChannel] = useState('stable');
  const [autoPublish, setAutoPublish] = useState(true);
  const [coverageTarget, setCoverageTarget] = useState(80);
  const [budgetWindow, setBudgetWindow] = useState<[number, number]>([25, 85]);
  const [bundleLimitKb, setBundleLimitKb] = useState<number | null>(95);

  // Right-column useForm + schema workbench
  const [lastSubmitted, setLastSubmitted] = useState<string | null>(null);
  const form = useForm({
    initialValues: {
      packageName: 'inpsrcl-ui',
      maintainerEmail: 'maintainers@inpsrcl.dev',
      targetSeats: 12,
      tier: 'oss',
      confirmChecklist: false,
    },
    schema: releaseRequestSchema,
    onSubmit: (values) => {
      const serialized = JSON.stringify(values, null, 2);
      setLastSubmitted(serialized);
      toast.success({
        title: 'Release manifest validated',
        description: `Validated ${values.packageName} (${values.tier}) via inpsrcl schema.`,
      });
    },
  });

  const allChecked = selectedModules.length === allModules.length;
  const isIndeterminate = selectedModules.length > 0 && !allChecked;

  const pkgMeta = form.getFieldMeta('packageName');
  const emailMeta = form.getFieldMeta('maintainerEmail');
  const seatsMeta = form.getFieldMeta('targetSeats');
  const termsMeta = form.getFieldMeta('confirmChecklist');

  return (
    <section id="forms" aria-labelledby="forms-heading" className="space-y-6">
      <div>
        <Heading level={2} size="2xl" id="forms-heading">
          Form Controls &amp; Shared Schema Validation
        </Heading>
        <Text size="sm" muted>
          Accessible <Code>FormField</Code>, <Code>Input</Code>, <Code>Textarea</Code>,{' '}
          <Code>Checkbox</Code>, <Code>RadioGroup</Code>, <Code>Switch</Code>, <Code>Select</Code>,{' '}
          <Code>Combobox</Code>, <Code>MultiSelect</Code>, <Code>Slider</Code>,{' '}
          <Code>RangeSlider</Code>, <Code>NumberInput</Code>, and <Code>useForm</Code> +{' '}
          <Code>schema.object</Code>.
        </Text>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card variant="outlined" padding="md">
            <Card.Header>
              <Heading level={3} size="lg">
                Interactive Control Suite
              </Heading>
            </Card.Header>
            <Card.Body>
              <Stack gap="4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Package Slug" hint="Joined leftAddon + clear button">
                    <Input
                      leftAddon="npm/"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      onClear={() => setSlug('')}
                      clearable
                    />
                  </FormField>

                  <FormField label="Registry Access">
                    <Select
                      options={PACKAGE_ACCESS_OPTIONS}
                      value={accessMode}
                      onValueChange={setAccessMode}
                      fullWidth
                    />
                  </FormField>
                </div>

                <FormField label="Release Summary (Auto-Resize + Character Counter)">
                  <Textarea
                    autoResize
                    maxLength={160}
                    showCount
                    rows={2}
                    value={releaseNotes}
                    onChange={(e) => setReleaseNotes(e.target.value)}
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Primary Tool (Combobox)">
                    <Combobox
                      multiple={false}
                      options={TOOLING_OPTIONS}
                      value={primaryTool}
                      onValueChange={setPrimaryTool}
                      clearable
                      fullWidth
                    />
                  </FormField>

                  <FormField label="Toolchain Tags (MultiSelect)">
                    <MultiSelect
                      options={TOOLING_OPTIONS}
                      value={multiStack}
                      onValueChange={setMultiStack}
                      clearable
                      fullWidth
                    />
                  </FormField>
                </div>

                <div
                  className="grid gap-5 border-t pt-4 sm:grid-cols-2"
                  style={{ borderColor: 'var(--inpsrcl-color-border)' }}
                >
                  <Stack gap="2">
                    <Checkbox
                      label="Include all modules"
                      checked={allChecked}
                      indeterminate={isIndeterminate}
                      onCheckedChange={(checked) => setSelectedModules(checked ? allModules : [])}
                    />
                    <Box pl="5">
                      <CheckboxGroup
                        aria-label="Included modules"
                        value={selectedModules}
                        onChange={setSelectedModules}
                      >
                        <Checkbox value="tokens" label="Tokens" />
                        <Checkbox value="forms" label="Forms" />
                        <Checkbox value="overlays" label="Overlays" />
                        <Checkbox value="widgets" label="Widgets" />
                      </CheckboxGroup>
                    </Box>
                  </Stack>

                  <Stack gap="4">
                    <FormField label="Distribution Channel">
                      <RadioGroup
                        value={releaseChannel}
                        onChange={setReleaseChannel}
                        orientation="horizontal"
                      >
                        <RadioItem value="stable" label="Stable" />
                        <RadioItem value="next" label="Next" />
                        <RadioItem value="canary" label="Canary" />
                      </RadioGroup>
                    </FormField>

                    <Switch
                      checked={autoPublish}
                      onCheckedChange={setAutoPublish}
                      label="Enable npm provenance signing"
                      labelPlacement="start"
                      labelAlign="center"
                    />
                  </Stack>
                </div>

                <div
                  className="grid gap-5 border-t pt-4 sm:grid-cols-2"
                  style={{ borderColor: 'var(--inpsrcl-color-border)' }}
                >
                  <Stack gap="4">
                    <Slider
                      label="Coverage Gate"
                      value={coverageTarget}
                      onValueChange={setCoverageTarget}
                      min={50}
                      max={100}
                      showValue
                      formatValue={(v) => `${v}%`}
                      marks={[
                        { value: 50, label: '50%' },
                        { value: 75, label: '75%' },
                        { value: 100, label: '100%' },
                      ]}
                    />
                    <RangeSlider
                      label="Bundle Size Window (kB)"
                      value={budgetWindow}
                      onValueChange={setBudgetWindow}
                      min={10}
                      max={120}
                      step={5}
                      showValue
                      formatValue={(v) => `${v}kB`}
                    />
                  </Stack>

                  <FormField label="Max Gzip Budget (kB)" hint="Arrow keys step cleanly">
                    <NumberInput
                      value={bundleLimitKb}
                      onValueChange={setBundleLimitKb}
                      min={10}
                      max={500}
                      step={5}
                      suffix=" kB"
                      stepperLayout="split"
                    />
                  </FormField>
                </div>
              </Stack>
            </Card.Body>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card variant="outlined" padding="md">
            <Card.Header>
              <Heading level={3} size="lg">
                useForm + Schema Boundary Validator
              </Heading>
            </Card.Header>
            <Card.Body>
              <form onSubmit={form.handleSubmit} noValidate>
                <Stack gap="4">
                  <Text size="xs" muted>
                    Validated directly at the hook boundary using <Code>schema.object</Code>,{' '}
                    <Code>schema.string</Code>, <Code>schema.number</Code>, <Code>schema.enum</Code>
                    , and <Code>.refine()</Code>. Try entering uppercase characters or{' '}
                    <Code>reserved</Code>.
                  </Text>

                  <FormField
                    label="Package Identifier"
                    required
                    error={pkgMeta.touched || form.submitCount > 0 ? pkgMeta.error : undefined}
                  >
                    <Input {...form.getFieldProps('packageName')} placeholder="my-package" />
                  </FormField>

                  <FormField
                    label="Maintainer Email"
                    required
                    error={emailMeta.touched || form.submitCount > 0 ? emailMeta.error : undefined}
                  >
                    <Input type="email" {...form.getFieldProps('maintainerEmail')} />
                  </FormField>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField
                      label="Target Maintainers (1–500)"
                      error={
                        seatsMeta.touched || form.submitCount > 0 ? seatsMeta.error : undefined
                      }
                    >
                      <NumberInput
                        value={form.values.targetSeats}
                        onValueChange={(val) => form.setFieldValue('targetSeats', val ?? 0)}
                        min={1}
                        max={500}
                      />
                    </FormField>

                    <FormField label="Release Tier">
                      <Select
                        value={form.values.tier}
                        onValueChange={(val) => form.setFieldValue('tier', val)}
                        options={[
                          { value: 'oss', label: 'Open Source' },
                          { value: 'team', label: 'Team Workspace' },
                          { value: 'enterprise', label: 'Enterprise' },
                        ]}
                        fullWidth
                      />
                    </FormField>
                  </div>

                  <FormField
                    error={termsMeta.touched || form.submitCount > 0 ? termsMeta.error : undefined}
                  >
                    <Checkbox
                      label="I confirm zero runtime dependencies in package.json"
                      {...form.getFieldProps('confirmChecklist', { type: 'checkbox' })}
                    />
                  </FormField>

                  <Stack direction="horizontal" gap="2">
                    <Button type="submit" variant="primary" loading={form.isSubmitting}>
                      Validate &amp; Submit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        form.reset();
                        setLastSubmitted(null);
                      }}
                    >
                      Reset
                    </Button>
                  </Stack>

                  {lastSubmitted && (
                    <Box p="3" bg="bgSubtle" border radius="md">
                      <Text size="xs" weight="semibold">
                        Validated Payload
                      </Text>
                      <div className="mt-2">
                        <Code block variant="plain">
                          {lastSubmitted}
                        </Code>
                      </div>
                    </Box>
                  )}
                </Stack>
              </form>
            </Card.Body>
          </Card>
        </div>
      </div>
    </section>
  );
}
