import { useState } from 'react';
import {
  Box,
  Button,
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
  ThemeProvider,
  useForm,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrator', description: 'Full workspace permissions' },
  { value: 'editor', label: 'Editor', description: 'Create and publish content' },
  { value: 'viewer', label: 'Viewer', description: 'Read-only access' },
  { value: 'billing', label: 'Billing (Unavailable)', disabled: true },
];

const FRAMEWORK_OPTIONS = [
  { value: 'react', label: 'React', keywords: ['ui', 'jsx'] },
  { value: 'typescript', label: 'TypeScript', keywords: ['types', 'ts'] },
  { value: 'vite', label: 'Vite', keywords: ['bundler', 'esm'] },
  { value: 'vitest', label: 'Vitest', keywords: ['testing'] },
  { value: 'eslint', label: 'ESLint', disabled: true },
];

const meta: Meta<typeof Input> = {
  title: 'Components/Form Controls',
  component: Input,
  tags: ['autodocs'],
  decorators: [
    (Story, context) => (
      <ThemeProvider applyToRoot={false}>
        <Box p="4" bg="bg" color="text" maxW={640}>
          {Story(context.args, context)}
        </Box>
      </ThemeProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Accessible form controls (FormField, Input, Textarea, Checkbox, RadioGroup, Switch, Select, Combobox, MultiSelect, Slider, RangeSlider, NumberInput) and useForm validation hook.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

function InputsAndTextareaDemo() {
  const [domain, setDomain] = useState('inpsrcl');
  const [notes, setNotes] = useState('Zero-runtime-dependency UI primitives.');

  return (
    <Stack gap="4">
      <FormField label="Package Slug" hint="Lowercase npm package identifier" required>
        <Input
          leftAddon="https://npmjs.com/package/"
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
          onClear={() => setDomain('')}
          clearable
          placeholder="my-package"
        />
      </FormField>
      <FormField label="Invalid Example" error="Must not contain spaces.">
        <Input defaultValue="invalid slug" variant="filled" />
      </FormField>
      <FormField label="Release Notes (Auto-Resize & Counter)">
        <Textarea
          autoResize
          maxLength={140}
          showCount
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
        />
      </FormField>
    </Stack>
  );
}

export const InputsAndTextarea: Story = {
  render: () => <InputsAndTextareaDemo />,
};

function CheckboxesRadiosAndSwitchDemo() {
  const allModules = ['tokens', 'primitives', 'forms'];
  const [selectedModules, setSelectedModules] = useState<string[]>(['tokens', 'forms']);
  const [themeChoice, setThemeChoice] = useState('system');
  const [notifications, setNotifications] = useState(true);

  const allChecked = selectedModules.length === allModules.length;
  const isIndeterminate = selectedModules.length > 0 && !allChecked;

  return (
    <Stack gap="5">
      <Stack gap="2">
        <Checkbox
          label="Select all modules"
          checked={allChecked}
          indeterminate={isIndeterminate}
          onCheckedChange={(checked) => setSelectedModules(checked ? allModules : [])}
        />
        <Box pl="5">
          <CheckboxGroup
            aria-label="Library modules"
            value={selectedModules}
            onChange={setSelectedModules}
          >
            <Checkbox value="tokens" label="Design Tokens" />
            <Checkbox value="primitives" label="Layout Primitives" />
            <Checkbox value="forms" label="Form Controls" />
          </CheckboxGroup>
        </Box>
      </Stack>

      <FormField label="Preferred Theme Mode">
        <RadioGroup value={themeChoice} onChange={setThemeChoice} orientation="horizontal">
          <RadioItem value="light" label="Light" />
          <RadioItem value="dark" label="Dark" />
          <RadioItem value="system" label="System" />
        </RadioGroup>
      </FormField>

      <Switch
        checked={notifications}
        onCheckedChange={setNotifications}
        label="Email release notifications"
        labelPlacement="start"
        labelAlign="center"
      />
    </Stack>
  );
}

export const CheckboxesRadiosAndSwitch: Story = {
  render: () => <CheckboxesRadiosAndSwitchDemo />,
};

function SelectAndComboboxDemo() {
  const [role, setRole] = useState('editor');
  const [singleStack, setSingleStack] = useState('typescript');
  const [multiStack, setMultiStack] = useState<string[]>(['react', 'vitest']);

  return (
    <Stack gap="4">
      <FormField label="Member Role (Select)">
        <Select options={ROLE_OPTIONS} value={role} onValueChange={setRole} clearable fullWidth />
      </FormField>
      <FormField label="Primary Tool (Single Combobox)">
        <Combobox
          multiple={false}
          options={FRAMEWORK_OPTIONS}
          value={singleStack}
          onValueChange={setSingleStack}
          clearable
          fullWidth
        />
      </FormField>
      <FormField
        label="Selected Stack (MultiSelect with Tag Pills & Backspace)"
        hint="Press Backspace inside empty input to remove the last pill."
      >
        <MultiSelect
          options={FRAMEWORK_OPTIONS}
          value={multiStack}
          onValueChange={setMultiStack}
          clearable
          fullWidth
        />
      </FormField>
    </Stack>
  );
}

export const SelectAndCombobox: Story = {
  render: () => <SelectAndComboboxDemo />,
};

function SlidersAndNumberInputDemo() {
  const [volume, setVolume] = useState(40);
  const [priceRange, setPriceRange] = useState<[number, number]>([20, 75]);
  const [budget, setBudget] = useState<number | null>(1250.5);

  return (
    <Stack gap="5">
      <Slider
        label="Audio Output"
        value={volume}
        onValueChange={setVolume}
        showValue
        marks={[
          { value: 0, label: '0%' },
          { value: 50, label: '50%' },
          { value: 100, label: '100%' },
        ]}
      />
      <RangeSlider
        label="Price Filter"
        value={priceRange}
        onValueChange={setPriceRange}
        min={0}
        max={100}
        step={5}
        minStepsBetweenThumbs={2}
        showValue
        formatValue={(v) => `$${v}`}
      />
      <FormField label="Monthly Budget (Split Stepper & Precision)">
        <NumberInput
          value={budget}
          onValueChange={setBudget}
          min={0}
          max={10000}
          step={25.5}
          precision={2}
          prefix="$"
          stepperLayout="split"
        />
      </FormField>
    </Stack>
  );
}

export const SlidersAndNumberInput: Story = {
  render: () => <SlidersAndNumberInputDemo />,
};

function UseFormValidationDemo() {
  const [submittedPayload, setSubmittedPayload] = useState<string | null>(null);

  const form = useForm({
    initialValues: {
      username: '',
      email: '',
      acceptTerms: false,
    },
    validators: {
      username: async (value) => {
        if (value.trim().length < 3) {
          return 'Username must be at least 3 characters.';
        }
        if (value.trim().toLowerCase() === 'admin') {
          return 'The username "admin" is reserved.';
        }
        return undefined;
      },
      email: (value) => {
        if (!value.includes('@')) {
          return 'Enter a valid email address.';
        }
        return undefined;
      },
      acceptTerms: (checked) => (!checked ? 'Please accept the license terms.' : undefined),
    },
    onSubmit: (values) => {
      setSubmittedPayload(JSON.stringify(values));
    },
  });

  const usernameField = form.getFieldProps('username');
  const emailField = form.getFieldProps('email');
  const termsField = form.getFieldProps('acceptTerms', { type: 'checkbox' });

  return (
    <form onSubmit={form.handleSubmit} noValidate>
      <Stack gap="4">
        <Heading level={4}>useForm Validation Showcase</Heading>
        <FormField
          label="Username"
          error={form.touched.username ? form.errors.username : undefined}
          required
        >
          <Input
            name={usernameField.name}
            value={usernameField.value}
            onChange={usernameField.onChange}
            onBlur={usernameField.onBlur}
            placeholder="Try typing admin"
          />
        </FormField>
        <FormField
          label="Email"
          error={form.touched.email ? form.errors.email : undefined}
          required
        >
          <Input
            type="email"
            name={emailField.name}
            value={emailField.value}
            onChange={emailField.onChange}
            onBlur={emailField.onBlur}
            placeholder="developer@example.com"
          />
        </FormField>
        <FormField error={form.touched.acceptTerms ? form.errors.acceptTerms : undefined}>
          <Checkbox
            name={termsField.name}
            checked={termsField.checked}
            onChange={termsField.onChange}
            onBlur={termsField.onBlur}
            label="I accept the MIT package terms"
          />
        </FormField>
        <Stack direction="horizontal" gap="2">
          <Button type="submit" variant="primary" loading={form.isSubmitting}>
            Submit Form
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              form.reset();
              setSubmittedPayload(null);
            }}
          >
            Reset
          </Button>
        </Stack>
        {submittedPayload && (
          <Text size="sm">
            Submitted: <Code>{submittedPayload}</Code>
          </Text>
        )}
      </Stack>
    </form>
  );
}

export const UseFormValidationWorkflow: Story = {
  render: () => <UseFormValidationDemo />,
};
