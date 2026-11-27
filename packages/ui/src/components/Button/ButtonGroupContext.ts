import { createContext, useContext } from 'react';
import type { ButtonSize, ButtonVariant } from './Button';

export interface ButtonGroupContextValue {
  /** Shared visual variant applied to buttons in the group unless overridden. */
  variant?: ButtonVariant;
  /** Shared size applied to buttons in the group unless overridden. */
  size?: ButtonSize;
  /** Disables all buttons in the group unless overridden. */
  disabled?: boolean;
  /** Whether adjacent button borders are attached. */
  attached?: boolean;
  /** Whether roving arrow-key focus management is active. */
  rovingFocus?: boolean;
}

export const ButtonGroupContext = createContext<ButtonGroupContextValue | null>(null);

export function useButtonGroup(): ButtonGroupContextValue | null {
  return useContext(ButtonGroupContext);
}
