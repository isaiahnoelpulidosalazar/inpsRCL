import type { ForwardedRef, HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';
import { CloseIconSvg } from './icons';
import { useHeaderMeta } from './presence';

export { CloseIconSvg as OverlayCloseIcon };

export function OverlayHeaderView(
  props: Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
    prefix: string;
    headingTag: 'h2' | 'h3';
    defaultCloseLabel: string;
    ctx: {
      isOpen: boolean;
      showCloseButton?: boolean;
      closeLabel?: string;
      titleId: string;
      descriptionId: string;
      setHasTitle: (mounted: boolean) => void;
      setHasDescription: (mounted: boolean) => void;
    } | null;
    title?: ReactNode;
    subtitle?: ReactNode;
    showCloseButton?: boolean;
    closeLabel?: string;
    divider?: boolean;
    onClose?: () => void;
    onDismiss: () => void;
    innerRef: ForwardedRef<HTMLDivElement>;
  }
) {
  const {
    prefix,
    headingTag: HeadingTag,
    defaultCloseLabel,
    ctx,
    title,
    subtitle,
    showCloseButton = ctx?.showCloseButton ?? true,
    closeLabel = ctx?.closeLabel ?? defaultCloseLabel,
    divider = true,
    onClose,
    onDismiss,
    innerRef,
    className,
    children,
    ...restProps
  } = props;

  const hasTitle = title !== undefined && title !== null && title !== false;
  const hasSubtitle = subtitle !== undefined && subtitle !== null && subtitle !== false;
  const hasChildren = children !== undefined && children !== null && children !== false;

  useHeaderMeta(ctx, hasTitle || hasChildren, hasSubtitle);

  return (
    <div
      ref={innerRef}
      className={cn(`${prefix}__header`, divider && `${prefix}__header--divided`, className)}
      {...restProps}
    >
      <div className={`${prefix}__header-content`}>
        {hasTitle ? (
          <HeadingTag id={ctx?.titleId} className={`${prefix}__title`}>
            {title}
          </HeadingTag>
        ) : hasChildren ? (
          <div id={ctx?.titleId} className={`${prefix}__title`}>
            {children}
          </div>
        ) : null}

        {hasSubtitle ? (
          <p id={ctx?.descriptionId} className={`${prefix}__subtitle`}>
            {subtitle}
          </p>
        ) : null}

        {hasTitle && hasChildren ? (
          <div className={`${prefix}__header-extra`}>{children}</div>
        ) : null}
      </div>

      {showCloseButton ? (
        <button
          type="button"
          className={`${prefix}__close`}
          aria-label={closeLabel}
          onClick={() => {
            if (ctx && !ctx.isOpen) {
              return;
            }
            onClose?.();
            onDismiss();
          }}
        >
          <CloseIconSvg className={`${prefix}__close-icon`} />
        </button>
      ) : null}
    </div>
  );
}

export function OverlayFooterView(
  props: HTMLAttributes<HTMLDivElement> & {
    prefix: string;
    align?: string;
    gap?: string;
    wrap?: boolean;
    divider?: boolean;
    innerRef: ForwardedRef<HTMLDivElement>;
  }
) {
  const {
    prefix,
    align = 'end',
    gap = 'sm',
    wrap = true,
    divider = true,
    innerRef,
    className,
    children,
    ...restProps
  } = props;

  return (
    <div
      ref={innerRef}
      className={cn(
        `${prefix}__footer`,
        `${prefix}__footer--align-${align}`,
        `${prefix}__footer--gap-${gap}`,
        wrap && `${prefix}__footer--wrap`,
        divider && `${prefix}__footer--divided`,
        className
      )}
      {...restProps}
    >
      {children}
    </div>
  );
}
