import { forwardRef, type ElementType, type ReactElement } from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';
import { extractTypographyStyleAndRest, type TypographyStyleProps } from './typographyProps';

export type CodeVariant = 'subtle' | 'outline' | 'plain';

export interface CodeOwnProps extends TypographyStyleProps {
  /** Render as a multi-line `<pre><code>` block instead of inline `<code>`. Defaults to `false`. */
  block?: boolean;
  /** Visual surface treatment (`'subtle' | 'outline' | 'plain'`). Defaults to `'subtle'`. */
  variant?: CodeVariant;
}

export type CodeProps<T extends ElementType = 'code'> = PolymorphicComponentProps<T, CodeOwnProps>;

export type CodeComponent = <T extends ElementType = 'code'>(
  props: PolymorphicComponentPropsWithRef<T, CodeOwnProps>
) => ReactElement | null;

const CodeRender = forwardRef<Element, CodeProps<'code'>>(function Code(props, ref) {
  const {
    as,
    block = false,
    variant = 'subtle',
    className,
    style,
    children,
    ...typographyAndDomProps
  } = props;

  const { computedStyle, restProps, isTruncated, isLineClamped } = extractTypographyStyleAndRest(
    typographyAndDomProps,
    {
      size: 'sm',
      weight: 'regular',
      lineHeight: block ? 'relaxed' : 'snug',
      fontFamily: 'mono',
      color: 'text',
    }
  );

  if (variant === 'subtle') {
    computedStyle.backgroundColor =
      computedStyle.backgroundColor ?? 'var(--inpsrcl-color-bg-subtle, #f1f5f9)';
    computedStyle.border = computedStyle.border ?? '1px solid var(--inpsrcl-color-border, #e2e8f0)';
  } else if (variant === 'outline') {
    computedStyle.backgroundColor = computedStyle.backgroundColor ?? 'transparent';
    computedStyle.border =
      computedStyle.border ?? '1px solid var(--inpsrcl-color-border-strong, #cbd5e1)';
  }

  const Component = (as ?? (block ? 'pre' : 'code')) as ElementType;
  const mergedStyle = style ? { ...computedStyle, ...style } : computedStyle;

  return (
    <Component
      ref={ref}
      className={cn(
        'inpsrcl-code',
        block ? 'inpsrcl-code--block' : 'inpsrcl-code--inline',
        `inpsrcl-code--${variant}`,
        isTruncated && 'inpsrcl-typography--truncate',
        isLineClamped && 'inpsrcl-typography--clamp',
        className
      )}
      style={mergedStyle}
      {...restProps}
    >
      {block && as === undefined ? <code>{children}</code> : children}
    </Component>
  );
});

export const Code = CodeRender as unknown as CodeComponent & { displayName?: string };
Code.displayName = 'Code';
