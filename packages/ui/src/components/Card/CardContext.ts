import { createContext, useContext } from 'react';

export type CardVariant = 'elevated' | 'outlined' | 'filled' | 'ghost';

export type CardElevation = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export type CardRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface CardContextValue {
  variant: CardVariant;
  elevation: CardElevation;
  padding: CardPadding;
  divided: boolean;
  interactive: boolean;
  disabled: boolean;
}

export const CardContext = createContext<CardContextValue | null>(null);

export function useCardContext(): CardContextValue | null {
  return useContext(CardContext);
}
