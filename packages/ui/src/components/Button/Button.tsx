import {
  forwardRef,
  type ElementType,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { useButtonGroup } from './ButtonGroupContext';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export type ButtonSpinnerPlacement = 'start' | 'end';

export interface ButtonOwnProps {
  /** Visual style variant. Defaults to `'primary'`. */
  variant?: ButtonVariant;
  /** Button height and typography size. Defaults to `'md'`. */
  size?: ButtonSize;
  /** Optional icon rendered before the button label. */
  leftIcon?: ReactNode;
  /** Optional icon rendered after the button label. */
  rightIcon?: ReactNode;
  /** Show loading spinner, set `aria-busy="true"`, and disable interaction. Defaults to `false`. */
  loading?: boolean;
  /** Optional text displayed while `loading` is `true`. */
  loadingText?: string;
  /** Custom spinner node rendered instead of the default SVG spinner while `loading` is `true`. */
  spinner?: ReactNode;
  /** Placement of the loading spinner relative to the label. Defaults to `'start'`. */
  spinnerPlacement?: ButtonSpinnerPlacement;
  /** Stretch button to `100%` container width. Defaults to `false`. */
  fullWidth?: boolean;
  /** Use square dimensions for icon-only buttons. Defaults to `false`. */
  iconOnly?: boolean;
  /** Disable button interactions. Defaults to `false`. */
  disabled?: boolean;
}

export type ButtonProps<T extends ElementType = 'button'> = PolymorphicComponentProps<
  T,
  ButtonOwnProps
>;

export type ButtonComponent = <T extends ElementType = 'button'>(
  props: PolymorphicComponentPropsWithRef<T, ButtonOwnProps>
) => ReactElement | null;

function DefaultSpinner() {
  return (
    <svg className="inpsrcl-button__spinner-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const ButtonRender = forwardRef<Element, ButtonProps<'button'>>(function Button(props, ref) {
  const group = useButtonGroup();

  const {
    as,
    variant: variantProp,
    size: sizeProp,
    leftIcon,
    rightIcon,
    loading = false,
    loadingText,
    spinner,
    spinnerPlacement = 'start',
    fullWidth = false,
    iconOnly = false,
    disabled: disabledProp,
    type,
    className,
    onClick,
    tabIndex,
    children,
    ...restProps
  } = props;

  const variant = variantProp ?? group?.variant ?? 'primary';
  const size = sizeProp ?? group?.size ?? 'md';
  const disabled = disabledProp ?? group?.disabled ?? false;

  const Component = (as ?? 'button') as ElementType;
  const isNativeButton = Component === 'button';
  const isDisabled = Boolean(disabled || loading);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const spinnerNode = (
    <span className="inpsrcl-button__spinner" aria-hidden="true">
      {spinner ?? <DefaultSpinner />}
    </span>
  );

  const showStartSpinner = loading && spinnerPlacement === 'start';
  const showEndSpinner = loading && spinnerPlacement === 'end';
  const displayContent = loading && loadingText !== undefined ? loadingText : children;

  const showLeftIcon = !showStartSpinner && leftIcon !== undefined && leftIcon !== null;
  const showRightIcon = !showEndSpinner && rightIcon !== undefined && rightIcon !== null;

  return (
    <Component
      ref={ref}
      type={isNativeButton ? (type ?? 'button') : type}
      disabled={isNativeButton ? isDisabled : undefined}
      aria-disabled={!isNativeButton && isDisabled ? true : undefined}
      aria-busy={loading || undefined}
      tabIndex={!isNativeButton && isDisabled ? -1 : tabIndex}
      onClick={handleClick}
      className={cn(
        'inpsrcl-button',
        `inpsrcl-button--${variant}`,
        `inpsrcl-button--${size}`,
        fullWidth && 'inpsrcl-button--full-width',
        iconOnly && 'inpsrcl-button--icon-only',
        loading && 'inpsrcl-button--loading',
        className
      )}
      {...restProps}
    >
      {showStartSpinner ? spinnerNode : null}
      {showLeftIcon ? (
        <span className="inpsrcl-button__icon inpsrcl-button__icon--left" aria-hidden="true">
          {leftIcon}
        </span>
      ) : null}
      {displayContent !== undefined && displayContent !== null ? (
        <span className="inpsrcl-button__label">{displayContent}</span>
      ) : null}
      {showRightIcon ? (
        <span className="inpsrcl-button__icon inpsrcl-button__icon--right" aria-hidden="true">
          {rightIcon}
        </span>
      ) : null}
      {showEndSpinner ? spinnerNode : null}
    </Component>
  );
});

export const Button = ButtonRender as unknown as ButtonComponent & { displayName?: string };
Button.displayName = 'Button';
