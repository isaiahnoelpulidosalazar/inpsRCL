import { createContext, useContext } from 'react';

export type FormFieldSize = 'sm' | 'md' | 'lg';

export type FormFieldOrientation = 'vertical' | 'horizontal';

export interface FormFieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
}

export interface FormFieldContextValue {
  id: string;
  labelId: string;
  hintId: string;
  errorId: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  size: FormFieldSize;
  hasHint: boolean;
  hasError: boolean;
}

export const FormFieldContext = createContext<FormFieldContextValue | null>(null);

export function useFormField(): FormFieldContextValue | null {
  return useContext(FormFieldContext);
}
