import { createRef } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DateRangePicker, FormField, ThemeProvider } from '../src';

describe('DateRangePicker', () => {
  it('selects start and end dates with live hover previews and emits ISO range values', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    const handleValueChange = vi.fn();

    render(
      <ThemeProvider>
        <FormField label="Booking window" hint="Pick check-in and check-out dates">
          <DateRangePicker
            name="stay"
            defaultValue={{ start: '2026-06-05', end: '2026-06-08' }}
            onChange={handleChange}
            onValueChange={handleValueChange}
          />
        </FormField>
      </ThemeProvider>
    );

    const startInput = screen.getByLabelText('Start date') as HTMLInputElement;
    const endInput = screen.getByLabelText('End date') as HTMLInputElement;
    expect(startInput.value).toBe('2026-06-05');
    expect(endInput.value).toBe('2026-06-08');

    const trigger = screen.getByRole('button', { name: 'Choose date range' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Calendar range' });
    const grid = within(dialog).getByRole('grid', { name: 'June 2026' });

    // Committed initial range marks days 5..8 as in-range
    expect(within(grid).getByRole('button', { name: /June 6, 2026/i })).toHaveAttribute(
      'data-in-range',
      'true'
    );

    // Click June 10 to start a new range
    const june10 = within(grid).getByRole('button', { name: /June 10, 2026/i });
    await user.click(june10);
    expect(startInput.value).toBe('2026-06-10');
    expect(endInput.value).toBe('');
    expect(dialog).toBeInTheDocument();

    // Hover June 14 to preview June 10..14
    const june14 = within(grid).getByRole('button', { name: /June 14, 2026/i });
    await user.hover(june14);

    expect(within(grid).getByRole('button', { name: /June 10, 2026/i })).toHaveAttribute(
      'data-preview-start',
      'true'
    );
    expect(within(grid).getByRole('button', { name: /June 12, 2026/i })).toHaveAttribute(
      'data-in-preview',
      'true'
    );
    expect(june14).toHaveAttribute('data-preview-end', 'true');

    // Hover earlier date (June 7) -> reverse hover preview spans June 7..10
    const june7 = within(grid).getByRole('button', { name: /June 7, 2026/i });
    await user.hover(june7);
    expect(june7).toHaveAttribute('data-preview-start', 'true');
    expect(within(grid).getByRole('button', { name: /June 8, 2026/i })).toHaveAttribute(
      'data-in-preview',
      'true'
    );
    expect(within(grid).getByRole('button', { name: /June 10, 2026/i })).toHaveAttribute(
      'data-preview-end',
      'true'
    );

    // Click June 14 to finalize June 10..14 range and auto-close
    await user.hover(june14);
    await user.click(june14);

    expect(screen.queryByRole('dialog', { name: 'Calendar range' })).not.toBeInTheDocument();
    expect(startInput.value).toBe('2026-06-10');
    expect(endInput.value).toBe('2026-06-14');
    expect(handleValueChange).toHaveBeenCalledWith({
      start: '2026-06-10',
      end: '2026-06-14',
    });
    expect(handleChange).toHaveBeenCalledWith(
      { start: '2026-06-10', end: '2026-06-14' },
      { start: expect.any(Date), end: expect.any(Date) },
      { start: '2026-06-10', end: '2026-06-14' }
    );
  });

  it('enforces minDate, maxDate, disabled dates, and allowDisabledInRange=false', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <ThemeProvider>
        <DateRangePicker
          defaultValue={{ start: '2026-09-10', end: '2026-09-12' }}
          minDate="2026-09-08"
          maxDate="2026-09-20"
          isDateDisabled={(_date, iso) => iso === '2026-09-15'}
          allowDisabledInRange={false}
          onChange={handleChange}
        />
      </ThemeProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Choose date range' }));
    const dialog = screen.getByRole('dialog', { name: 'Calendar range' });

    const beforeMin = within(dialog).getByRole('button', { name: /September 7, 2026/i });
    const afterMax = within(dialog).getByRole('button', { name: /September 21, 2026/i });
    const blockedDay = within(dialog).getByRole('button', { name: /September 15, 2026/i });

    expect(beforeMin).toHaveAttribute('aria-disabled', 'true');
    expect(afterMax).toHaveAttribute('aria-disabled', 'true');
    expect(blockedDay).toHaveAttribute('aria-disabled', 'true');

    // Clicking disabled dates does nothing
    await user.click(beforeMin);
    await user.click(blockedDay);
    expect(handleChange).not.toHaveBeenCalled();

    // Start on Sep 14, attempt end on Sep 17 (crosses disabled Sep 15) -> restarts start at Sep 17
    await user.click(within(dialog).getByRole('button', { name: /September 14, 2026/i }));
    await user.click(within(dialog).getByRole('button', { name: /September 17, 2026/i }));
    expect(handleChange).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();

    // Now click Sep 19 -> valid range Sep 17..19
    await user.click(within(dialog).getByRole('button', { name: /September 19, 2026/i }));
    expect(handleChange).toHaveBeenCalledWith(
      { start: '2026-09-17', end: '2026-09-19' },
      { start: expect.any(Date), end: expect.any(Date) },
      { start: '2026-09-17', end: '2026-09-19' }
    );
  });

  it('supports dual-month view, keyboard range selection, formatted output, and clear', async () => {
    const user = userEvent.setup();
    const startRef = createRef<HTMLInputElement>();
    const endRef = createRef<HTMLInputElement>();
    const handleChange = vi.fn();

    render(
      <ThemeProvider>
        <DateRangePicker
          ref={startRef}
          endInputRef={endRef}
          defaultValue={{ start: '2026-10-28', end: '2026-11-02' }}
          numberOfMonths={2}
          displayFormat="medium"
          valueFormat="formatted"
          clearable
          onChange={handleChange}
        />
      </ThemeProvider>
    );

    const startInput = screen.getByLabelText('Start date') as HTMLInputElement;
    const endInput = screen.getByLabelText('End date') as HTMLInputElement;
    expect(startRef.current).toBe(startInput);
    expect(endRef.current).toBe(endInput);
    expect(startInput.value).toBe('Oct 28, 2026');
    expect(endInput.value).toBe('Nov 2, 2026');

    await user.click(screen.getByRole('button', { name: 'Choose date range' }));
    const dialog = screen.getByRole('dialog', { name: 'Calendar range' });

    const grids = within(dialog).getAllByRole('grid');
    expect(grids).toHaveLength(2);
    expect(within(dialog).getByRole('grid', { name: 'October 2026' })).toBeInTheDocument();
    expect(within(dialog).getByRole('grid', { name: 'November 2026' })).toBeInTheDocument();

    // Keyboard selection: Enter starts at Oct 28, ArrowRight x3 -> Oct 31, Enter completes
    await user.keyboard('{Enter}');
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(
      within(within(dialog).getByRole('grid', { name: 'October 2026' })).getByRole('button', {
        name: /October 31, 2026/i,
      })
    ).toHaveAttribute('data-preview-end', 'true');

    await user.keyboard('{Enter}');
    expect(screen.queryByRole('dialog', { name: 'Calendar range' })).not.toBeInTheDocument();
    expect(handleChange).toHaveBeenCalledWith(
      { start: 'Oct 28, 2026', end: 'Oct 31, 2026' },
      { start: expect.any(Date), end: expect.any(Date) },
      { start: '2026-10-28', end: '2026-10-31' }
    );

    // Inline clear resets both inputs
    await user.click(screen.getByRole('button', { name: 'Clear date range' }));
    expect(startInput.value).toBe('');
    expect(endInput.value).toBe('');
    expect(handleChange).toHaveBeenLastCalledWith(
      { start: null, end: null },
      { start: null, end: null },
      { start: null, end: null }
    );

    // Manual typed start date commits on Enter
    await user.type(startInput, '2026-12-01');
    fireEvent.keyDown(startInput, { key: 'Enter' });
    expect(startInput.value).toBe('Dec 1, 2026');
  });
});
