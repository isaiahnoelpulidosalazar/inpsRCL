import { useState } from 'react';
import {
  Box,
  Code,
  DatePicker,
  DateRangePicker,
  FormField,
  Stack,
  Text,
  ThemeProvider,
  type DateRangeValue,
} from 'inpsrcl';
import type { Meta, StoryObj } from './storyTypes';

const meta: Meta<typeof DatePicker> = {
  title: 'Components/DatePicker',
  component: DatePicker,
  tags: ['autodocs'],
  decorators: [
    (Story, context) => (
      <ThemeProvider applyToRoot={false}>
        <Box p="4" bg="bg" color="text" maxW={560}>
          {Story(context.args, context)}
        </Box>
      </ThemeProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Accessible DatePicker and DateRangePicker with calendar grid navigation, month/year switchers, min/max & custom disabled date rules, dual-month range previews, and FormField integration.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

function SingleDatePickerDemo() {
  const [date, setDate] = useState<string | null>('2026-11-18');

  return (
    <Stack gap="3">
      <FormField label="Release Target Date" hint="Weekends are disabled in this example.">
        <DatePicker
          value={date}
          onValueChange={setDate}
          minDate="2026-11-01"
          maxDate="2026-12-31"
          isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
          displayFormat="medium"
          clearable
          fullWidth
        />
      </FormField>
      <Text size="sm" muted>
        Selected ISO value: <Code>{date ?? 'null'}</Code>
      </Text>
    </Stack>
  );
}

export const SingleDatePicker: Story = {
  render: () => <SingleDatePickerDemo />,
};

function DualMonthDateRangePickerDemo() {
  const [range, setRange] = useState<DateRangeValue>({
    start: '2026-11-10',
    end: '2026-11-24',
  });

  return (
    <Stack gap="3">
      <FormField label="Sprint Window (2-Month Calendar)">
        <DateRangePicker
          value={range}
          onValueChange={setRange}
          numberOfMonths={2}
          clearable
          fullWidth
        />
      </FormField>
      <Text size="sm" muted>
        Range: <Code>{range.start ?? 'none'}</Code> to <Code>{range.end ?? 'none'}</Code>
      </Text>
    </Stack>
  );
}

export const DualMonthDateRangePicker: Story = {
  render: () => <DualMonthDateRangePickerDemo />,
};

export const FormFieldValidationState: Story = {
  render: () => (
    <Stack gap="4">
      <FormField
        label="Contract Effective Date"
        error="Please select a future effective date."
        required
      >
        <DatePicker clearable fullWidth />
      </FormField>
      <FormField label="Blackout Dates (Read-Only)" readOnly>
        <DateRangePicker defaultValue={{ start: '2026-12-24', end: '2026-12-31' }} fullWidth />
      </FormField>
    </Stack>
  ),
};
