import {
  forwardRef,
  useState,
  type ElementType,
  type ImgHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type AvatarShape = 'circle' | 'rounded' | 'square';

export type AvatarTone = 'neutral' | 'accent' | 'info' | 'success' | 'warning' | 'danger';

export type AvatarStatus = 'online' | 'offline' | 'away' | 'busy';

export interface AvatarOwnProps {
  /** Image source URL. Falls back to initials or `fallback` if omitted or on load error. */
  src?: string;
  /** Accessible image alt text (also used as fallback label). */
  alt?: string;
  /** Full name used to derive initials and accessible label when `alt` is omitted. */
  name?: string;
  /** Avatar dimensions. Defaults to `'md'`. */
  size?: AvatarSize;
  /** Corner geometry. Defaults to `'circle'`. */
  shape?: AvatarShape;
  /** Fallback background/text tone. Defaults to `'neutral'`. */
  tone?: AvatarTone;
  /** Optional presence indicator dot in the bottom-right corner. */
  status?: AvatarStatus;
  /** Accessible label for the presence indicator dot. */
  statusLabel?: string;
  /** Render an accent focus/highlight ring around the avatar. Defaults to `false`. */
  ring?: boolean;
  /** Custom fallback node rendered when no image is available or loading fails. */
  fallback?: ReactNode;
  /** Custom initials extractor overriding default first/last word extraction. */
  getInitials?: (name: string) => string;
  /** Additional attributes forwarded to the underlying `<img>` element. */
  imgProps?: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'>;
}

export type AvatarProps<T extends ElementType = 'span'> = PolymorphicComponentProps<
  T,
  AvatarOwnProps
>;

export type AvatarComponent = <T extends ElementType = 'span'>(
  props: PolymorphicComponentPropsWithRef<T, AvatarOwnProps>
) => ReactElement | null;

export function getAvatarInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    return '';
  }
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

const AvatarRender = forwardRef<Element, AvatarProps<'span'>>(function Avatar(props, ref) {
  const {
    as,
    src,
    alt,
    name,
    size = 'md',
    shape = 'circle',
    tone = 'neutral',
    status,
    statusLabel,
    ring = false,
    fallback,
    getInitials = getAvatarInitials,
    imgProps,
    className,
    role,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-hidden': ariaHidden,
    children,
    ...restProps
  } = props;

  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const Component = (as ?? 'span') as ElementType;
  const showImage = Boolean(src) && failedSrc !== src;
  const accessibleText = ariaLabel ?? alt ?? name;
  const hasAccessibleName = Boolean(accessibleText || ariaLabelledBy);

  const initials = name ? getInitials(name) : '';

  const handleImageError = (event: SyntheticEvent<HTMLImageElement>) => {
    setFailedSrc(src ?? null);
    imgProps?.onError?.(event);
  };

  const renderFallback = (): ReactNode => {
    if (children !== undefined && children !== null) {
      return (
        <span className="inpsrcl-avatar__fallback" aria-hidden="true">
          {children}
        </span>
      );
    }
    if (fallback !== undefined && fallback !== null) {
      return (
        <span className="inpsrcl-avatar__fallback" aria-hidden="true">
          {fallback}
        </span>
      );
    }
    if (initials.length > 0) {
      return (
        <span className="inpsrcl-avatar__initials" aria-hidden="true">
          {initials}
        </span>
      );
    }
    return (
      <span className="inpsrcl-avatar__fallback" aria-hidden="true">
        <svg
          className="inpsrcl-avatar__fallback-icon"
          viewBox="0 0 24 24"
          fill="currentColor"
          focusable="false"
        >
          <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2.25c-4.14 0-7.5 2.46-7.5 5.5a.75.75 0 0 0 .75.75h13.5a.75.75 0 0 0 .75-.75c0-3.04-3.36-5.5-7.5-5.5Z" />
        </svg>
      </span>
    );
  };

  const isNonInteractive = Component !== 'button' && Component !== 'a';
  const resolvedRole =
    role ?? (!showImage && isNonInteractive && hasAccessibleName ? 'img' : undefined);
  const resolvedAriaLabel = !showImage ? (ariaLabel ?? alt ?? name) : ariaLabel;
  const resolvedAriaHidden =
    ariaHidden ?? (!showImage && !hasAccessibleName && !statusLabel ? true : undefined);

  return (
    <Component
      ref={ref}
      role={resolvedRole}
      aria-label={resolvedAriaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-hidden={resolvedAriaHidden}
      className={cn(
        'inpsrcl-avatar',
        `inpsrcl-avatar--${size}`,
        `inpsrcl-avatar--${shape}`,
        `inpsrcl-avatar--${tone}`,
        ring && 'inpsrcl-avatar--ring',
        className
      )}
      {...restProps}
    >
      {showImage ? (
        <img
          {...imgProps}
          src={src}
          alt={alt ?? name ?? ''}
          onError={handleImageError}
          className={cn('inpsrcl-avatar__image', imgProps?.className)}
        />
      ) : (
        renderFallback()
      )}
      {status ? (
        <span
          role={statusLabel ? 'img' : undefined}
          aria-label={statusLabel}
          aria-hidden={statusLabel ? undefined : true}
          className={cn('inpsrcl-avatar__status', `inpsrcl-avatar__status--${status}`)}
        />
      ) : null}
    </Component>
  );
});

export const Avatar = AvatarRender as unknown as AvatarComponent & { displayName?: string };
Avatar.displayName = 'Avatar';
