import {
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useMemo,
  type AriaAttributes,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs, type PossibleRef } from '../../utils/refs';
import { usePopoverContext } from './PopoverContext';

export interface PopoverTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Single interactive element to clone with ARIA and click props, or fallback button content. */
  children: ReactNode;
  /** When `true` and `children` is a single React element, clones props onto that element instead of wrapping in a `<button>`. Defaults to `true`. */
  asChild?: boolean;
  /** Override the `aria-haspopup` attribute injected onto the trigger. Defaults to `'dialog'`. */
  hasPopup?: AriaAttributes['aria-haspopup'];
}

interface ClonedTriggerElementProps {
  id?: string;
  ref?: Ref<HTMLElement>;
  disabled?: boolean;
  className?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-haspopup'?: AriaAttributes['aria-haspopup'];
  'aria-disabled'?: boolean;
  'data-state'?: 'open' | 'closed';
}

export const PopoverTrigger = forwardRef<HTMLElement, PopoverTriggerProps>(
  function PopoverTrigger(props, ref) {
    const popover = usePopoverContext();
    const {
      children,
      asChild = true,
      hasPopup = 'dialog',
      disabled: disabledProp,
      className,
      onClick,
      onKeyDown,
      id: idProp,
      type = 'button',
      ...restProps
    } = props;

    const isDisabled = Boolean(disabledProp ?? popover?.disabled);
    const isOpen = popover?.isOpen ?? false;
    const triggerId = idProp ?? popover?.triggerId;

    const handleTriggerClick = useCallback(
      (event: MouseEvent<HTMLElement>) => {
        onClick?.(event as MouseEvent<HTMLButtonElement>);
        if (event.defaultPrevented || isDisabled) {
          return;
        }
        popover?.toggle();
      },
      [isDisabled, onClick, popover]
    );

    const handleTriggerKeyDown = useCallback(
      (event: KeyboardEvent<HTMLElement>) => {
        onKeyDown?.(event as KeyboardEvent<HTMLButtonElement>);
      },
      [onKeyDown]
    );

    const isClonableElement = asChild && isValidElement<ClonedTriggerElementProps>(children);
    const childElement = isClonableElement
      ? (children as ReactElement<ClonedTriggerElementProps>)
      : null;
    const childRef = childElement?.props.ref as PossibleRef<HTMLElement>;

    const mergedTriggerRef = useMemo(
      () => mergeRefs<HTMLElement>(popover?.triggerRef, ref, childRef),
      [popover?.triggerRef, ref, childRef]
    );

    if (childElement) {
      const childProps = childElement.props;
      const childDisabled = Boolean(childProps.disabled || isDisabled);

      return cloneElement(childElement, {
        ...restProps,
        id: childProps.id ?? triggerId,
        ref: mergedTriggerRef,
        className: cn(childProps.className, className),
        'aria-expanded': isOpen,
        'aria-controls': isOpen ? popover?.contentId : undefined,
        'aria-haspopup': childProps['aria-haspopup'] ?? hasPopup,
        'aria-disabled': childDisabled ? true : childProps['aria-disabled'],
        'data-state': isOpen ? 'open' : 'closed',
        onClick: (event: MouseEvent<HTMLElement>) => {
          childProps.onClick?.(event);
          handleTriggerClick(event);
        },
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
          childProps.onKeyDown?.(event);
          handleTriggerKeyDown(event);
        },
      });
    }

    return (
      <button
        {...restProps}
        id={triggerId}
        ref={mergedTriggerRef as Ref<HTMLButtonElement>}
        type={type}
        disabled={isDisabled}
        aria-expanded={isOpen}
        aria-controls={isOpen ? popover?.contentId : undefined}
        aria-haspopup={hasPopup}
        data-state={isOpen ? 'open' : 'closed'}
        className={cn('inpsrcl-popover__trigger', className)}
        onClick={handleTriggerClick as (event: MouseEvent<HTMLButtonElement>) => void}
        onKeyDown={handleTriggerKeyDown as (event: KeyboardEvent<HTMLButtonElement>) => void}
      >
        {children}
      </button>
    );
  }
);

PopoverTrigger.displayName = 'PopoverTrigger';
