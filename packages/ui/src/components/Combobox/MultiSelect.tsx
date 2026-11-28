import { forwardRef } from 'react';
import {
  Combobox,
  type ComboboxMultiProps,
  type ComboboxOption,
  type ComboboxSize,
  type ComboboxVariant,
} from './Combobox';

export type MultiSelectSize = ComboboxSize;

export type MultiSelectVariant = ComboboxVariant;

export type MultiSelectOption = ComboboxOption;

export type MultiSelectProps = Omit<ComboboxMultiProps, 'multiple'>;

export const MultiSelect = forwardRef<HTMLInputElement, MultiSelectProps>(
  function MultiSelect(props, ref) {
    return <Combobox {...props} ref={ref} multiple />;
  }
);

MultiSelect.displayName = 'MultiSelect';
