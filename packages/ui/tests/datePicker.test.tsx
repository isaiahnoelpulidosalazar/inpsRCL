import { createRef } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DatePicker, FormField, ThemeProvider } from '../src';

describe('DatePicker', () => {
  it('opens calendar grid, switches months/years, selects a date, and emits ISO output', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    const handleValueChange = vi.fn();

    render(
      <ThemeProvider>
        <FormField label="Start date" hint="Select project kickoff">
          <DatePicker
            name="startDate"
            defaultValue="2026-05-14"
            onChange={handleChange}
            onValueChange={handleValueChange}
          />
        </FormField>
      </ThemeProvider>
    );

    const input = screen.getByLabelText('Start date') as HTMLInputElement;
    expect(input).toHaveAccessibleDescription('Select project kickoff');
    expect(input.value).toBe('2026-05-14');

    const trigger = screen.getByRole('button', { name: 'Choose date' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const dialog = screen.getByRole('dialog', { name: 'Calendar' });
    expect(dialog).toBeInTheDocument();

    const grid = within(dialog).getByRole('grid', { name: 'May 2026' });
    expect(grid).toBeInTheDocument();

    const selectedDay = within(grid).getByRole('button', {
      name: /Thursday, May 14, 2026/i,
    });
    expect(selectedDay).toHaveAttribute('aria-pressed', 'true');

    // Switch month via select dropdown
    const monthSelect = within(dialog).getByLabelText('Month') as HTMLSelectElement;
    await user.selectOptions(monthSelect, '6'); // July
    expect(within(dialog).getByRole('grid', { name: 'July 2026' })).toBeInTheDocument();

    // Switch year via select dropdown
    const yearSelect = within(dialog).getByLabelText('Year') as HTMLSelectElement;
    await user.selectOptions(yearSelect, '2027');
    expect(within(dialog).getByRole('grid', { name: 'July 2027' })).toBeInTheDocument();

    // Navigate back 1 month via previous month button -> June 2027
    await user.click(within(dialog).getByRole('button', { name: 'Previous month' }));
    const juneGrid = within(dialog).getByRole('grid', { name: 'June 2027' });

    await user.click(within(juneGrid).getByRole('button', { name: /Tuesday, June 15, 2027/i }));

    expect(screen.queryByRole('dialog', { name: 'Calendar' })).not.toBeInTheDocument();
    expect(input.value).toBe('2027-06-15');
    expect(handleValueChange).toHaveBeenCalledWith('2027-06-15');
    expect(handleChange).toHaveBeenCalledWith('2027-06-15', expect.any(Date), '2027-06-15');
  });

  it('supports keyboard date navigation across days, weeks, months, years, and Escape close', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <ThemeProvider>
        <DatePicker aria-label="Scheduled date" defaultValue="2026-05-14" onChange={handleChange} />
      </ThemeProvider>
    );

    const trigger = screen.getByRole('button', { name: 'Choose date' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Calendar' });
    const day14 = within(dialog).getByRole('button', { name: /May 14, 2026/i });
    expect(day14).toHaveFocus();

    // ArrowRight -> May 15
    await user.keyboard('{ArrowRight}');
    expect(within(dialog).getByRole('button', { name: /May 15, 2026/i })).toHaveFocus();

    // ArrowDown (+7 days) -> May 22
    await user.keyboard('{ArrowDown}');
    expect(within(dialog).getByRole('button', { name: /May 22, 2026/i })).toHaveFocus();

    // Home -> start of week (Sunday May 17)
    await user.keyboard('{Home}');
    expect(within(dialog).getByRole('button', { name: /May 17, 2026/i })).toHaveFocus();

    // End -> end of week (Saturday May 23)
    await user.keyboard('{End}');
    expect(within(dialog).getByRole('button', { name: /May 23, 2026/i })).toHaveFocus();

    // PageDown -> next month (June 23, 2026)
    await user.keyboard('{PageDown}');
    expect(within(dialog).getByRole('grid', { name: 'June 2026' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /June 23, 2026/i })).toHaveFocus();

    // Shift+PageUp -> previous year (June 23, 2025)
    await user.keyboard('{Shift>}{PageUp}{/Shift}');
    expect(within(dialog).getByRole('grid', { name: 'June 2025' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /June 23, 2025/i })).toHaveFocus();

    // Enter selects focused date and closes dialog
    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog', { name: 'Calendar' })).not.toBeInTheDocument();
    expect(handleChange).toHaveBeenCalledWith('2025-06-23', expect.any(Date), '2025-06-23');

    // Reopen and close via Escape without selecting
    await user.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Calendar' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Calendar' })).not.toBeInTheDocument();
  });

  it('enforces minDate, maxDate, and custom isDateDisabled constraints', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <ThemeProvider>
        <DatePicker
          aria-label="Booking date"
          defaultValue="2026-08-12"
          minDate="2026-08-10"
          maxDate="2026-08-20"
          isDateDisabled={(date) => date.getDay() === 0 || date.getDay() === 6}
          onChange={handleChange}
        />
      </ThemeProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Choose date' }));
    const dialog = screen.getByRole('dialog', { name: 'Calendar' });

    const beforeMin = within(dialog).getByRole('button', { name: /August 9, 2026/i });
    const weekendDay = within(dialog).getByRole('button', { name: /August 15, 2026/i });
    const validDay = within(dialog).getByRole('button', { name: /August 14, 2026/i });

    expect(beforeMin).toHaveAttribute('aria-disabled', 'true');
    expect(weekendDay).toHaveAttribute('aria-disabled', 'true');
    expect(validDay).not.toHaveAttribute('aria-disabled');

    await user.click(beforeMin);
    await user.click(weekendDay);
    expect(handleChange).not.toHaveBeenCalled();

    await user.click(validDay);
    expect(handleChange).toHaveBeenCalledWith('2026-08-14', expect.any(Date), '2026-08-14');
  });

  it('supports formatted display and formatted output values alongside manual typing and ref forwarding', async () => {
    const user = userEvent.setup();
    const inputRef = createRef<HTMLInputElement>();
    const handleChange = vi.fn();

    const { container } = render(
      <ThemeProvider>
        <DatePicker
          ref={inputRef}
          aria-label="Formatted date"
          name="formattedDate"
          defaultValue="2026-04-05"
          displayFormat="medium"
          valueFormat="formatted"
          clearable
          onChange={handleChange}
        />
      </ThemeProvider>
    );

    const input = screen.getByLabelText('Formatted date') as HTMLInputElement;
    expect(inputRef.current).toBe(input);
    expect(input.value).toBe('Apr 5, 2026');

    const hiddenInput = container.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hiddenInput.value).toBe('Apr 5, 2026');

    // Manual ISO typing commits on Enter and displays medium format
    await user.clear(input);
    await user.type(input, '2026-11-29');
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(input.value).toBe('Nov 29, 2026');
    expect(handleChange).toHaveBeenCalledWith('Nov 29, 2026', expect.any(Date), '2026-11-29');

    // Inline clear resets value to null
    await user.click(screen.getByRole('button', { name: 'Clear date' }));
    expect(input.value).toBe('');
    expect(handleChange).toHaveBeenLastCalledWith(null, null, null);
  });
});
