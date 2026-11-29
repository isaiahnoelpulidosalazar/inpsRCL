import type { InputHTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import type { PortalContainer } from '../../primitives/Portal';
import type { TagTone, TagVariant } from '../Badge/Tag';

export type ComboboxSize = 'sm' | 'md' | 'lg';

export type ComboboxVariant = 'outline' | 'filled';

export interface ComboboxOption {
  /** Unique string value for the option. */
  value: string;
  /** Display content rendered in the listbox and inside selected Tag pills. */
  label: ReactNode;
  /** Optional plain-text string matched during filtering when `label` is JSX. */
  textValue?: string;
  /** Optional secondary description line shown beneath the option label. */
  description?: ReactNode;
  /** Optional extra keywords indexed by the default search filter. */
  keywords?: ReadonlyArray<string>;
  /** Prevent selecting, highlighting, or removing this option. Defaults to `false`. */
  disabled?: boolean;
}

export interface ComboboxBaseProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'defaultValue' | 'onChange'
> {
  /** Available selectable options. */
  options: ReadonlyArray<ComboboxOption>;
  /** Controlled search filter query value. */
  inputValue?: string;
  /** Initial search filter query for uncontrolled usage. */
  defaultInputValue?: string;
  /** Callback fired when the search input value changes. */
  onInputChange?: (inputValue: string) => void;
  /** Controlled open state of the listbox popup. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Callback fired when the listbox opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Placeholder shown inside the search input when empty. Defaults to `'Search options...'`. */
  placeholder?: string;
  /** Text rendered in the listbox when `options` is empty. Defaults to `'No options available'`. */
  emptyMessage?: ReactNode;
  /** Text rendered when search filtering yields zero matching options. Defaults to `'No matching options'`. */
  noMatchesMessage?: ReactNode;
  /** Optional field name emitted via hidden `<input>` elements for form submission. */
  name?: string;
  /** Control height and typography scale. Inherits from `FormField` or defaults to `'md'`. */
  size?: ComboboxSize;
  /** Visual surface variant. Defaults to `'outline'`. */
  variant?: ComboboxVariant;
  /** Mark control invalid and set `aria-invalid="true"`. */
  invalid?: boolean;
  /** Prevent opening or mutating selections while keeping the input focusable. Defaults to `false`. */
  readOnly?: boolean;
  /** Mark control required (`aria-required="true"`). */
  required?: boolean;
  /** Show a clear-all button when any value or search query is active. Defaults to `false`. */
  clearable?: boolean;
  /** Accessible label for the clear-all button. Defaults to `'Clear selection'`. */
  clearLabel?: string;
  /** Stretch control width to `100%`. Defaults to `false`. */
  fullWidth?: boolean;
  /** Maximum height of the Portal listbox menu. Defaults to `'16rem'`. */
  maxMenuHeight?: number | string;
  /** Maximum number of selectable options allowed when `multiple` is enabled. */
  maxSelections?: number;
  /** Close the listbox immediately after selecting an option. Defaults to `false` in multi mode and `true` in single mode. */
  closeOnSelect?: boolean;
  /** Clear the search query after selecting an option in multi mode. Defaults to `true`. */
  clearInputOnSelect?: boolean;
  /** Visual tone for selected `Tag` pills. Defaults to `'accent'`. */
  tagTone?: TagTone;
  /** Visual fill variant for selected `Tag` pills. Defaults to `'subtle'`. */
  tagVariant?: TagVariant;
  /** Render selected `Tag` pills with fully rounded pill corners. Defaults to `false`. */
  tagPill?: boolean;
  /** Custom filter predicate used to match `options` against the current search input. */
  filterOption?: (option: ComboboxOption, inputValue: string) => boolean;
  /** Custom Portal mount container for the listbox popup. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Optional custom renderer for each option row in the listbox. */
  renderOption?: (
    option: ComboboxOption,
    state: { selected: boolean; highlighted: boolean; disabled: boolean }
  ) => ReactNode;
  /** Optional custom renderer for selected `Tag` pills in multi-select mode. */
  renderTag?: (
    option: ComboboxOption,
    helpers: { onRemove: () => void; disabled: boolean }
  ) => ReactNode;
  /** Optional class name applied directly to the search `<input>` element. */
  inputClassName?: string;
  /** Optional class name applied to the Portal listbox menu. */
  menuClassName?: string;
}

export interface ComboboxMultiProps extends ComboboxBaseProps {
  /** Enable multi-select mode with removable `Tag` pills and Backspace deletion. Defaults to `true`. */
  multiple?: true;
  /** Controlled array of selected option values. */
  value?: ReadonlyArray<string>;
  /** Initial selected option values for uncontrolled usage. */
  defaultValue?: ReadonlyArray<string>;
  /** Callback fired with updated selected value array and matching option objects. */
  onChange?: (value: string[], selectedOptions: ComboboxOption[]) => void;
  /** Convenience callback receiving only the updated selected string values array. */
  onValueChange?: (value: string[]) => void;
}

export interface ComboboxSingleProps extends ComboboxBaseProps {
  /** Enable single-select searchable combobox mode. */
  multiple: false;
  /** Controlled selected option value. */
  value?: string;
  /** Initial selected option value for uncontrolled usage. */
  defaultValue?: string;
  /** Callback fired with the selected value and matching option object (or `''`/`undefined`). */
  onChange?: (value: string, selectedOption: ComboboxOption | undefined) => void;
  /** Convenience callback receiving only the next string value. */
  onValueChange?: (value: string) => void;
}

export type ComboboxProps = ComboboxMultiProps | ComboboxSingleProps;

export type ComboboxComponent = {
  (props: ComboboxMultiProps & { ref?: Ref<HTMLInputElement> }): ReactElement | null;
  (props: ComboboxSingleProps & { ref?: Ref<HTMLInputElement> }): ReactElement | null;
  displayName?: string;
};
