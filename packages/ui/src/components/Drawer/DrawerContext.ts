import { createContext, useContext } from 'react';

export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom';

export type DrawerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

export type DrawerCloseReason = 'escape' | 'backdrop' | 'close-button';

export type DrawerBodyPadding = 'none' | 'sm' | 'md' | 'lg';

export type DrawerFooterAlign = 'start' | 'center' | 'end' | 'between';

export type DrawerFooterGap = 'none' | 'xs' | 'sm' | 'md' | 'lg';

export interface DrawerContextValue {
  isOpen: boolean;
  placement: DrawerPlacement;
  size: DrawerSize;
  titleId: string;
  descriptionId: string;
  setHasTitle: (mounted: boolean) => void;
  setHasDescription: (mounted: boolean) => void;
  showCloseButton: boolean;
  closeLabel: string;
  requestClose: (reason: DrawerCloseReason) => void;
}

export const DrawerContext = createContext<DrawerContextValue | null>(null);

export function useDrawerContext(): DrawerContextValue | null {
  return useContext(DrawerContext);
}
