import { createContext, useContext, type RefObject } from 'react';

export type AccordionType = 'single' | 'multiple';

export type AccordionVariant = 'bordered' | 'separated' | 'ghost' | 'filled';

export type AccordionSize = 'sm' | 'md' | 'lg';

export type AccordionRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type AccordionChevronPlacement = 'start' | 'end';

export interface AccordionContextValue {
  type: AccordionType;
  collapsible: boolean;
  expandedValues: ReadonlyArray<string>;
  isItemExpanded: (value: string) => boolean;
  toggleItem: (value: string) => void;
  disabled: boolean;
  variant: AccordionVariant;
  size: AccordionSize;
  radius: AccordionRadius;
  chevronPlacement: AccordionChevronPlacement;
  keepMounted: boolean;
  loop: boolean;
  rootRef: RefObject<HTMLDivElement | null>;
}

export interface AccordionItemContextValue {
  value: string;
  isExpanded: boolean;
  isDisabled: boolean;
  triggerId: string;
  contentId: string;
  toggle: () => void;
}

export const AccordionContext = createContext<AccordionContextValue | null>(null);

export const AccordionItemContext = createContext<AccordionItemContextValue | null>(null);

export function useAccordionContext(): AccordionContextValue | null {
  return useContext(AccordionContext);
}

export function useAccordionItemContext(): AccordionItemContextValue | null {
  return useContext(AccordionItemContext);
}
