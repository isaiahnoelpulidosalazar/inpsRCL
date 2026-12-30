import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { OverlayHeaderView } from '../../utils/overlayCloseIcon';
import { resolveReturnTarget } from '../../utils/refs';
import { usePopoverContext } from './PopoverContext';

export interface PopoverHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Primary heading content linked automatically to `aria-labelledby` on the popover. */
  title?: ReactNode;
  /** Optional supporting description linked automatically to `aria-describedby` on the popover. */
  subtitle?: ReactNode;
  /** Render a dismiss button in the header corner. Defaults to `false`. */
  showCloseButton?: boolean;
  /** Accessible `aria-label` for the close button. Defaults to `'Close popover'`. */
  closeLabel?: string;
  /** Optional callback fired when the header close button is clicked. */
  onClose?: () => void;
  /** Render a bottom divider border below the header. Defaults to `true`. */
  divider?: boolean;
}

export const PopoverHeader = forwardRef<HTMLDivElement, PopoverHeaderProps>(function PopoverHeader(
  { showCloseButton = false, ...restProps },
  ref
) {
  const popover = usePopoverContext();
  return (
    <OverlayHeaderView
      {...restProps}
      showCloseButton={showCloseButton}
      innerRef={ref}
      prefix="inpsrcl-popover"
      headingTag="h3"
      defaultCloseLabel="Close popover"
      ctx={popover}
      onDismiss={() => {
        popover?.setOpen(false, 'close-button');
        if (popover?.restoreFocus) {
          resolveReturnTarget(popover.returnFocusTo, popover.triggerRef.current, true)?.focus({
            preventScroll: true,
          });
        }
      }}
    />
  );
});

PopoverHeader.displayName = 'PopoverHeader';
