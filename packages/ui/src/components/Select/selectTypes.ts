import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { PortalContainer } from '../../primitives/Portal';

export type SelectSize = 'sm' | 'md' | 'lg';

export type SelectVariant = 'outline' | 'filled';

export interface SelectOption {
  /** Unique string value for the option. */
  value: string;
  /** Display content for the option and selected trigger label. */
  label: ReactNode;
  /** Optional plain-text string used for typeahead character matching when `label` is JSX. */
  textValue?: string;
  /** Optional secondary description line shown beneath the option label. */
  description?: ReactNode;
  /** Prevent selecting or highlighting this option. Defaults to `false`. */
  disabled?: boolean;
}

export interface SelectProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'defaultValue' | 'onChange'
> {
  /** Available select options. */
  options: ReadonlyArray<SelectOption>;
  /** Controlled selected option value. */
  value?: string;
  /** Initial selected option value for uncontrolled usage. */
  defaultValue?: string;
  /** Callback fired with the selected value and matching option object (or `''`/`undefined` when cleared). */
  onChange?: (value: string, option: SelectOption | undefined) => void;
  /** Convenience callback receiving only the next string value. */
  onValueChange?: (value: string) => void;
  /** Controlled open state of the listbox popup. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Callback fired when the listbox opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Placeholder text shown when no option is selected. Defaults to `'Select an option...'`. */
  placeholder?: string;
  /** Text rendered in the listbox when `options` is empty. Defaults to `'No options available'`. */
  emptyMessage?: ReactNode;
  /** Optional field name emitted via a hidden `<input>` for HTML form submission. */
  name?: string;
  /** Trigger height and typography size. Inherits from `FormField` or defaults to `'md'`. */
  size?: SelectSize;
  /** Visual surface variant. Defaults to `'outline'`. */
  variant?: SelectVariant;
  /** Mark control invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Prevent opening/changing value while keeping focusable. Defaults to `false`. */
  readOnly?: boolean;
  /** Mark control required (`aria-required="true"`). */
  required?: boolean;
  /** Show a clear button when a value is selected. Defaults to `false`. */
  clearable?: boolean;
  /** Accessible label for the clear button. Defaults to `'Clear selection'`. */
  clearLabel?: string;
  /** Stretch control width to `100%`. Defaults to `false`. */
  fullWidth?: boolean;
  /** Maximum height of the Portal listbox menu. Defaults to `'16rem'`. */
  maxMenuHeight?: number | string;
  /** Custom Portal mount container for the listbox popup. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Optional custom renderer for each option row. */
  renderOption?: (
    option: SelectOption,
    state: { selected: boolean; highlighted: boolean; disabled: boolean }
  ) => ReactNode;
  /** Optional custom renderer for the selected trigger text. */
  renderValue?: (option: SelectOption | undefined) => ReactNode;
  /** Optional class name applied directly to the `<button role="combobox">` trigger. */
  triggerClassName?: string;
  /** Optional class name applied to the Portal listbox menu. */
  menuClassName?: string;
}
