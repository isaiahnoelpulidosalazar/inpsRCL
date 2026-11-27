import { createContext, useContext, type ChangeEvent } from 'react';

export type CheckboxSize = 'sm' | 'md' | 'lg';

export type CheckboxTone = 'accent' | 'neutral' | 'danger';

export interface CheckboxGroupContextValue {
  name?: string;
  value: ReadonlyArray<string>;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  size?: CheckboxSize;
  tone?: CheckboxTone;
  toggleValue: (
    itemValue: string,
    nextChecked: boolean,
    event: ChangeEvent<HTMLInputElement>
  ) => void;
}

export const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

export function useCheckboxGroup(): CheckboxGroupContextValue | null {
  return useContext(CheckboxGroupContext);
}
