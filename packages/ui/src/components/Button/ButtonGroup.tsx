import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { resolveSpaceValue, type SpacingPropValue } from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import type { ButtonSize, ButtonVariant } from './Button';
import { ButtonGroupContext } from './ButtonGroupContext';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type ButtonGroupOrientation = 'horizontal' | 'vertical';

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Buttons or button wrappers rendered inside the group. */
  children?: ReactNode;
  /** Shared style variant applied to child buttons unless overridden. */
  variant?: ButtonVariant;
  /** Shared size applied to child buttons unless overridden. */
  size?: ButtonSize;
  /** Disable all buttons in the group. Defaults to `false`. */
  disabled?: boolean;
  /** Collapse adjacent button borders and inner border radii. Defaults to `false`. */
  attached?: boolean;
  /** Layout and arrow-key navigation axis. Defaults to `'horizontal'`. */
  orientation?: ButtonGroupOrientation;
  /** Gap between unattached buttons (spacing token or CSS length). */
  gap?: SpacingPropValue;
  /** Stretch group container to `100%` width. Defaults to `false`. */
  fullWidth?: boolean;
  /** Enable WAI-ARIA roving tabindex and Arrow/Home/End navigation. Defaults to `true`. */
  rovingFocus?: boolean;
  /** Wrap Arrow-key navigation from end to start and vice versa. Defaults to `true`. */
  loop?: boolean;
}

const ENABLED_BUTTON_SELECTOR =
  'button:not(:disabled):not([aria-disabled="true"]), a.insrcl-button:not([aria-disabled="true"]), [role="button"]:not([aria-disabled="true"])';

function getNavigableButtons(container: HTMLElement | null): HTMLElement[] {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll<HTMLElement>(ENABLED_BUTTON_SELECTOR)).filter(
    (element) => element.getAttribute('aria-hidden') !== 'true'
  );
}

function syncRovingTabIndex(buttons: HTMLElement[], activeButton: HTMLElement | null): void {
  if (buttons.length === 0) {
    return;
  }

  const target = activeButton && buttons.includes(activeButton) ? activeButton : buttons[0];
  for (const button of buttons) {
    button.tabIndex = button === target ? 0 : -1;
  }
}

export const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  {
    children,
    variant,
    size,
    disabled,
    attached = false,
    orientation = 'horizontal',
    gap,
    fullWidth = false,
    rovingFocus = true,
    loop = true,
    role = 'group',
    className,
    style,
    onKeyDown,
    onFocusCapture,
    ...restProps
  },
  forwardedRef
) {
  const groupRef = useRef<HTMLDivElement>(null);
  const activeButtonRef = useRef<HTMLElement | null>(null);
  const combinedRef = useMemo(() => mergeRefs(groupRef, forwardedRef), [forwardedRef]);

  useIsomorphicLayoutEffect(() => {
    if (!rovingFocus) {
      return;
    }

    const buttons = getNavigableButtons(groupRef.current);
    if (buttons.length === 0) {
      activeButtonRef.current = null;
      return;
    }

    const activeElement =
      typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    const preferred =
      activeElement && buttons.includes(activeElement) ? activeElement : activeButtonRef.current;
    const resolved = preferred && buttons.includes(preferred) ? preferred : buttons[0];

    activeButtonRef.current = resolved;
    syncRovingTabIndex(buttons, resolved);
  }, [rovingFocus, disabled, children]);

  const handleFocusCapture = useCallback(
    (event: FocusEvent<HTMLDivElement>) => {
      if (rovingFocus) {
        const target = event.target as HTMLElement | null;
        const buttons = getNavigableButtons(groupRef.current);
        if (target && buttons.includes(target)) {
          activeButtonRef.current = target;
          syncRovingTabIndex(buttons, target);
        }
      }
      onFocusCapture?.(event);
    },
    [onFocusCapture, rovingFocus]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);

      if (
        !rovingFocus ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const nextKey = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown';
      const prevKey = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp';

      if (
        event.key !== nextKey &&
        event.key !== prevKey &&
        event.key !== 'Home' &&
        event.key !== 'End'
      ) {
        return;
      }

      const buttons = getNavigableButtons(groupRef.current);
      if (buttons.length === 0) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const currentIndex = target ? buttons.indexOf(target) : -1;
      if (currentIndex === -1) {
        return;
      }

      let nextIndex = currentIndex;
      if (event.key === nextKey) {
        if (currentIndex === buttons.length - 1) {
          nextIndex = loop ? 0 : currentIndex;
        } else {
          nextIndex = currentIndex + 1;
        }
      } else if (event.key === prevKey) {
        if (currentIndex === 0) {
          nextIndex = loop ? buttons.length - 1 : currentIndex;
        } else {
          nextIndex = currentIndex - 1;
        }
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = buttons.length - 1;
      }

      const nextButton = buttons[nextIndex];
      if (!nextButton) {
        return;
      }

      event.preventDefault();
      activeButtonRef.current = nextButton;
      syncRovingTabIndex(buttons, nextButton);
      nextButton.focus();
    },
    [loop, onKeyDown, orientation, rovingFocus]
  );

  const contextValue = useMemo(
    () => ({
      variant,
      size,
      disabled,
      attached,
      rovingFocus,
    }),
    [attached, disabled, rovingFocus, size, variant]
  );

  const resolvedGap = attached ? undefined : resolveSpaceValue(gap);
  const mergedStyle: CSSProperties | undefined =
    resolvedGap !== undefined
      ? ({
          '--insrcl-button-group-gap': resolvedGap,
          ...style,
        } as CSSProperties)
      : style;

  return (
    <ButtonGroupContext.Provider value={contextValue}>
      <div
        ref={combinedRef}
        role={role}
        aria-orientation={orientation}
        aria-disabled={disabled || undefined}
        onFocusCapture={handleFocusCapture}
        onKeyDown={handleKeyDown}
        style={mergedStyle}
        className={cn(
          'insrcl-button-group',
          `insrcl-button-group--${orientation}`,
          attached && 'insrcl-button-group--attached',
          fullWidth && 'insrcl-button-group--full-width',
          className
        )}
        {...restProps}
      >
        {children}
      </div>
    </ButtonGroupContext.Provider>
  );
});

ButtonGroup.displayName = 'ButtonGroup';
