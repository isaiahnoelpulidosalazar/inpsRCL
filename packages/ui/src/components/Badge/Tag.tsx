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
import type { BadgeSize, BadgeTone, BadgeVariant } from './Badge';

export type TagTone = BadgeTone;
export type TagVariant = BadgeVariant;
export type TagSize = BadgeSize;

export interface TagOwnProps {
  /** Surface fill style. Defaults to `'subtle'`. */
  variant?: TagVariant;
  /** Semantic color tone. Defaults to `'neutral'`. */
  tone?: TagTone;
  /** Tag height and font size. Defaults to `'md'`. */
  size?: TagSize;
  /** Use fully rounded pill borders. Defaults to `false`. */
  pill?: boolean;
  /** Optional icon rendered before the tag label. */
  leftIcon?: ReactNode;
  /** Render the dismiss button. Defaults to `true` when `onDismiss` is provided. */
  dismissible?: boolean;
  /** Callback invoked when the dismiss button is clicked. */
  onDismiss?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Accessible `aria-label` for the dismiss button. */
  dismissLabel?: string;
  /** Disable tag and dismiss button interactions. Defaults to `false`. */
  disabled?: boolean;
}

export type TagProps<T extends ElementType = 'span'> = PolymorphicComponentProps<T, TagOwnProps>;

export type TagComponent = <T extends ElementType = 'span'>(
  props: PolymorphicComponentPropsWithRef<T, TagOwnProps>
) => ReactElement | null;

function DismissIcon() {
  return (
    <svg className="insrcl-tag__dismiss-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

const TagRender = forwardRef<Element, TagProps<'span'>>(function Tag(props, ref) {
  const {
    as,
    variant = 'subtle',
    tone = 'neutral',
    size = 'md',
    pill = false,
    leftIcon,
    dismissible,
    onDismiss,
    dismissLabel,
    disabled = false,
    className,
    children,
    ...restProps
  } = props;

  const Component = (as ?? 'span') as ElementType;
  const showDismiss = dismissible ?? Boolean(onDismiss);
  const resolvedDismissLabel =
    dismissLabel ??
    (typeof children === 'string' || typeof children === 'number'
      ? `Remove ${children}`
      : 'Remove tag');

  const handleDismiss = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onDismiss?.(event);
  };

  return (
    <Component
      ref={ref}
      aria-disabled={disabled || undefined}
      className={cn(
        'insrcl-tag',
        `insrcl-tag--${variant}`,
        `insrcl-tag--${tone}`,
        `insrcl-tag--${size}`,
        pill && 'insrcl-tag--pill',
        className
      )}
      {...restProps}
    >
      {leftIcon !== undefined && leftIcon !== null ? (
        <span className="insrcl-tag__icon" aria-hidden="true">
          {leftIcon}
        </span>
      ) : null}
      {children !== undefined && children !== null ? (
        <span className="insrcl-tag__label">{children}</span>
      ) : null}
      {showDismiss ? (
        <button
          type="button"
          className="insrcl-tag__dismiss"
          aria-label={resolvedDismissLabel}
          disabled={disabled}
          onClick={handleDismiss}
        >
          <DismissIcon />
        </button>
      ) : null}
    </Component>
  );
});

export const Tag = TagRender as unknown as TagComponent & { displayName?: string };
Tag.displayName = 'Tag';
