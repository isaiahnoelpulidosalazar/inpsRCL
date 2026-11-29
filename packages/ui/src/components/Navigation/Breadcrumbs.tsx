import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useMemo,
  useState,
  type ElementType,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {
  PolymorphicComponentProps,
  PolymorphicComponentPropsWithRef,
} from '../../primitives/styleProps';
import { cn } from '../../utils/cn';

export type BreadcrumbsSize = 'sm' | 'md' | 'lg';

export interface BreadcrumbItemOwnProps {
  /** Destination URL. When provided (and not disabled), renders an anchor element. */
  href?: string;
  /** Mark this item as the current active page (`aria-current="page"`). */
  isCurrent?: boolean;
  /** Optional leading icon rendered before the item label. */
  icon?: ReactNode;
  /** Disable interaction for this item. Defaults to `false`. */
  disabled?: boolean;
}

export type BreadcrumbItemProps<T extends ElementType = 'a'> = PolymorphicComponentProps<
  T,
  BreadcrumbItemOwnProps
>;

export type BreadcrumbItemComponent = (<T extends ElementType = 'a'>(
  props: PolymorphicComponentPropsWithRef<T, BreadcrumbItemOwnProps>
) => ReactElement | null) & {
  displayName?: string;
};

export interface BreadcrumbItemData {
  /** Unique key when providing declarative `items`. */
  id?: string;
  /** Visible content for the breadcrumb item. */
  label: ReactNode;
  /** Optional destination URL. */
  href?: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Explicitly mark this item as the current page (`aria-current="page"`). */
  isCurrent?: boolean;
  /** Disable interaction for this item. */
  disabled?: boolean;
  /** Optional click handler. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface BreadcrumbsProps extends HTMLAttributes<HTMLElement> {
  /** Declarative list of breadcrumb items (alternative to `BreadcrumbItem` children). */
  items?: ReadonlyArray<BreadcrumbItemData>;
  /** Custom separator node rendered between items. Defaults to a chevron icon. */
  separator?: ReactNode;
  /** Typography and spacing size scale. Defaults to `'md'`. */
  size?: BreadcrumbsSize;
  /** Maximum visible items before middle items collapse into an ellipsis control. */
  maxItems?: number;
  /** Number of leading items preserved before the ellipsis when truncated. Defaults to `1`. */
  itemsBeforeCollapse?: number;
  /** Number of trailing items preserved after the ellipsis when truncated. Defaults to `2`. */
  itemsAfterCollapse?: number;
  /** Custom ellipsis indicator node. Defaults to `'…'`. */
  ellipsis?: ReactNode;
  /** Accessible `aria-label` for the expand-ellipsis button. Defaults to `'Show full breadcrumb path'`. */
  expandLabel?: string;
  /** Allow clicking the ellipsis button to reveal all collapsed items. Defaults to `true`. */
  expandOnClick?: boolean;
  /** Callback fired when the collapsed ellipsis control is clicked. */
  onExpand?: () => void;
  /** Automatically mark the final item with `aria-current="page"` if none is marked. Defaults to `true`. */
  autoCurrent?: boolean;
  /** Optional max width for each breadcrumb label with CSS ellipsis truncation. */
  maxItemWidth?: number | string;
}

export type BreadcrumbsComponent = typeof BreadcrumbsRender & {
  displayName?: string;
  Item: BreadcrumbItemComponent;
};

function DefaultBreadcrumbSeparator() {
  return (
    <svg
      className="insrcl-breadcrumbs__separator-svg"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6 3.5L10.5 8 6 12.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const BreadcrumbItemRender = forwardRef<Element, BreadcrumbItemProps<'a'>>(
  function BreadcrumbItem(props, ref) {
    const {
      as,
      href,
      isCurrent = false,
      icon,
      disabled = false,
      onClick,
      className,
      children,
      ...restProps
    } = props;

    const hasHref = typeof href === 'string' && href.length > 0;
    const isInteractiveButton = !as && !hasHref && !isCurrent && typeof onClick === 'function';

    const Component = (as ??
      (hasHref && !disabled ? 'a' : isInteractiveButton ? 'button' : 'span')) as ElementType;
    const isNativeButton = Component === 'button';

    const handleClick = (event: MouseEvent<HTMLElement>) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onClick?.(event as MouseEvent<HTMLAnchorElement>);
    };

    const hasIcon = icon !== undefined && icon !== null && icon !== false;

    return (
      <Component
        ref={ref}
        href={Component === 'a' || as ? (disabled ? undefined : href) : undefined}
        type={isNativeButton ? 'button' : undefined}
        disabled={isNativeButton ? disabled : undefined}
        aria-current={isCurrent ? 'page' : undefined}
        aria-disabled={disabled && !isNativeButton ? true : undefined}
        onClick={onClick || disabled ? handleClick : undefined}
        className={cn(
          'insrcl-breadcrumbs__link',
          isCurrent && 'insrcl-breadcrumbs__link--current',
          disabled && 'insrcl-breadcrumbs__link--disabled',
          className
        )}
        {...restProps}
      >
        {hasIcon ? (
          <span className="insrcl-breadcrumbs__icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="insrcl-breadcrumbs__label">{children}</span>
      </Component>
    );
  }
);

export const BreadcrumbItem = BreadcrumbItemRender as unknown as BreadcrumbItemComponent;
BreadcrumbItem.displayName = 'BreadcrumbItem';

const BreadcrumbsRender = forwardRef<HTMLElement, BreadcrumbsProps>(
  function Breadcrumbs(props, ref) {
    const {
      items,
      separator,
      size = 'md',
      maxItems,
      itemsBeforeCollapse = 1,
      itemsAfterCollapse = 2,
      ellipsis = '…',
      expandLabel = 'Show full breadcrumb path',
      expandOnClick = true,
      onExpand,
      autoCurrent = true,
      maxItemWidth,
      'aria-label': ariaLabel = 'Breadcrumb',
      className,
      style,
      children,
      ...restProps
    } = props;

    const [expanded, setExpanded] = useState(false);

    const resolvedNodes = useMemo<ReactNode[]>(() => {
      if (items !== undefined) {
        const hasExplicitCurrent = items.some((item) => item.isCurrent === true);
        return items.map((item, index) => {
          const isLast = index === items.length - 1;
          const isCurrent = item.isCurrent ?? (autoCurrent && !hasExplicitCurrent && isLast);
          return (
            <BreadcrumbItem
              key={item.id ?? `${index}-${typeof item.label === 'string' ? item.label : 'item'}`}
              href={item.href}
              icon={item.icon}
              isCurrent={isCurrent}
              disabled={item.disabled}
              onClick={item.onClick}
            >
              {item.label}
            </BreadcrumbItem>
          );
        });
      }

      const childArray = Children.toArray(children);
      if (!autoCurrent || childArray.length === 0) {
        return childArray;
      }

      const hasExplicitCurrent = childArray.some(
        (child) =>
          isValidElement<BreadcrumbItemOwnProps>(child) && child.props.isCurrent !== undefined
      );

      if (hasExplicitCurrent) {
        return childArray;
      }

      const lastIndex = childArray.length - 1;
      return childArray.map((child, index) => {
        if (index === lastIndex && isValidElement<BreadcrumbItemOwnProps>(child)) {
          return cloneElement(child, { isCurrent: true });
        }
        return child;
      });
    }, [autoCurrent, children, items]);

    const shouldCollapse =
      !expanded &&
      maxItems !== undefined &&
      maxItems >= 2 &&
      resolvedNodes.length > maxItems &&
      itemsBeforeCollapse + itemsAfterCollapse < resolvedNodes.length;

    const visibleEntries = useMemo<Array<{ key: string; node: ReactNode; isEllipsis?: boolean }>>(
      () => {
        if (!shouldCollapse) {
          return resolvedNodes.map((node, index) => ({
            key: isValidElement(node) && node.key != null ? String(node.key) : `crumb-${index}`,
            node,
          }));
        }

        const safeBefore = Math.max(1, itemsBeforeCollapse);
        const safeAfter = Math.max(1, itemsAfterCollapse);
        const head = resolvedNodes.slice(0, safeBefore);
        const tail = resolvedNodes.slice(resolvedNodes.length - safeAfter);

        const entries: Array<{ key: string; node: ReactNode; isEllipsis?: boolean }> = [];
        head.forEach((node, index) => {
          entries.push({
            key: isValidElement(node) && node.key != null ? String(node.key) : `head-${index}`,
            node,
          });
        });

        entries.push({
          key: 'insrcl-breadcrumbs-ellipsis',
          isEllipsis: true,
          node: (
            <button
              type="button"
              className="insrcl-breadcrumbs__ellipsis-button"
              aria-label={expandLabel}
              onClick={() => {
                onExpand?.();
                if (expandOnClick) {
                  setExpanded(true);
                }
              }}
            >
              {ellipsis}
            </button>
          ),
        });

        tail.forEach((node, index) => {
          entries.push({
            key: isValidElement(node) && node.key != null ? String(node.key) : `tail-${index}`,
            node,
          });
        });

        return entries;
      },
      [
        ellipsis,
        expandLabel,
        expandOnClick,
        itemsAfterCollapse,
        itemsBeforeCollapse,
        onExpand,
        resolvedNodes,
        shouldCollapse,
      ]
    );

    const separatorNode = separator !== undefined ? separator : <DefaultBreadcrumbSeparator />;

    const mergedStyle = useMemo(() => {
      if (maxItemWidth === undefined) {
        return style;
      }
      const widthValue = typeof maxItemWidth === 'number' ? `${maxItemWidth}px` : maxItemWidth;
      return {
        '--insrcl-breadcrumbs-max-item-width': widthValue,
        ...style,
      };
    }, [maxItemWidth, style]);

    return (
      <nav
        ref={ref}
        aria-label={ariaLabel}
        style={mergedStyle}
        className={cn(
          'insrcl-breadcrumbs',
          `insrcl-breadcrumbs--size-${size}`,
          maxItemWidth !== undefined && 'insrcl-breadcrumbs--truncate',
          className
        )}
        {...restProps}
      >
        <ol className="insrcl-breadcrumbs__list">
          {visibleEntries.map((entry, index) => (
            <li
              key={entry.key}
              className={cn(
                'insrcl-breadcrumbs__item',
                entry.isEllipsis && 'insrcl-breadcrumbs__item--ellipsis'
              )}
            >
              {index > 0 ? (
                <span className="insrcl-breadcrumbs__separator" aria-hidden="true">
                  {separatorNode}
                </span>
              ) : null}
              {entry.node}
            </li>
          ))}
        </ol>
      </nav>
    );
  }
);

export const Breadcrumbs = Object.assign(BreadcrumbsRender, {
  displayName: 'Breadcrumbs',
  Item: BreadcrumbItem,
}) as BreadcrumbsComponent;
