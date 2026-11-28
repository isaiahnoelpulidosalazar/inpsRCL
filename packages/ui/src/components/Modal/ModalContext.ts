import { createContext, useContext } from 'react';

export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full';

export type ModalPlacement = 'center' | 'top';

export type ModalScrollBehavior = 'inside' | 'outside';

export type ModalCloseReason = 'escape' | 'backdrop' | 'close-button';

export type ModalFooterAlign = 'start' | 'center' | 'end' | 'between';

export type ModalFooterGap = 'none' | 'xs' | 'sm' | 'md' | 'lg';

export type ModalBodyPadding = 'none' | 'sm' | 'md' | 'lg';

export interface ModalContextValue {
  isOpen: boolean;
  size: ModalSize;
  scrollBehavior: ModalScrollBehavior;
  titleId: string;
  descriptionId: string;
  setHasTitle: (mounted: boolean) => void;
  setHasDescription: (mounted: boolean) => void;
  showCloseButton: boolean;
  closeLabel: string;
  requestClose: (reason: ModalCloseReason) => void;
}

export const ModalContext = createContext<ModalContextValue | null>(null);

export function useModalContext(): ModalContextValue | null {
  return useContext(ModalContext);
}
