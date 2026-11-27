import { createContext, useContext, type SyntheticEvent } from 'react';

export type RadioSize = 'sm' | 'md' | 'lg';

export type RadioTone = 'accent' | 'neutral' | 'danger';

export interface RadioGroupContextValue {
  name?: string;
  value: string | undefined;
  activeValue: string | undefined;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  size?: RadioSize;
  tone?: RadioTone;
  selectValue: (nextValue: string, event?: SyntheticEvent) => void;
  setActiveValue: (nextValue: string) => void;
}

export const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export function useRadioGroup(): RadioGroupContextValue | null {
  return useContext(RadioGroupContext);
}
