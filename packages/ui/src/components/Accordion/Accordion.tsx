import {
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactElement,
  type Ref,
} from 'react';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import { AccordionContent } from './AccordionContent';
import {
  AccordionContext,
  type AccordionChevronPlacement,
  type AccordionContextValue,
  type AccordionRadius,
  type AccordionSize,
  type AccordionType,
  type AccordionVariant,
} from './AccordionContext';
import { AccordionItem } from './AccordionItem';
import { AccordionTrigger } from './AccordionTrigger';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface AccordionBaseProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange'
> {
  /** Visual container style. Defaults to `'bordered'`. */
  variant?: AccordionVariant;
  /** Spacing and typography scale for triggers and panels. Defaults to `'md'`. */
  size?: AccordionSize;
  /** Border radius token scale. Defaults to `'lg'`. */
  radius?: AccordionRadius;
  /** Placement of the expand/collapse chevron icon inside triggers. Defaults to `'end'`. */
  chevronPlacement?: AccordionChevronPlacement;
  /** Disable all accordion items. Defaults to `false`. */
  disabled?: boolean;
  /** Keep collapsed panel contents mounted in the DOM inside their hidden region. Defaults to `false`. */
  keepMounted?: boolean;
  /** Wrap ArrowUp/ArrowDown keyboard navigation across triggers. Defaults to `true`. */
  loop?: boolean;
  /** Stretch accordion container to `100%` width. Defaults to `true`. */
  fullWidth?: boolean;
}

export interface AccordionSingleProps extends AccordionBaseProps {
  /** Allow only a single item to be expanded at a time. Defaults to `'single'`. */
  type?: 'single';
  /** Controlled expanded item value (`''` or `null` when all items are collapsed). */
  value?: string | null;
  /** Initial expanded item value for uncontrolled usage. */
  defaultValue?: string | null;
  /** Callback fired with the next expanded item value (`''` when collapsed). */
  onValueChange?: (value: string) => void;
  /** Allow collapsing the currently expanded item by clicking its trigger again. Defaults to `true`. */
  collapsible?: boolean;
}

export interface AccordionMultipleProps extends AccordionBaseProps {
  /** Allow multiple items to be expanded simultaneously. */
  type: 'multiple';
  /** Controlled array of expanded item values. */
  value?: ReadonlyArray<string>;
  /** Initial array of expanded item values for uncontrolled usage. */
  defaultValue?: ReadonlyArray<string>;
  /** Callback fired with the updated array of expanded item values. */
  onValueChange?: (value: string[]) => void;
  /** Unused in `'multiple'` mode (all items can always be individually collapsed). */
  collapsible?: never;
}

export type AccordionProps = AccordionSingleProps | AccordionMultipleProps;

export type AccordionComponent = {
  (props: AccordionSingleProps & { ref?: Ref<HTMLDivElement> }): ReactElement | null;
  (props: AccordionMultipleProps & { ref?: Ref<HTMLDivElement> }): ReactElement | null;
  displayName?: string;
  Item: typeof AccordionItem;
  Trigger: typeof AccordionTrigger;
  Content: typeof AccordionContent;
};

function normalizeExpandedValues(
  input: string | null | ReadonlyArray<string> | undefined,
  type: AccordionType
): string[] {
  if (input === undefined || input === null) {
    return [];
  }

  if (Array.isArray(input)) {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of input) {
      if (typeof item === 'string' && item.length > 0 && !seen.has(item)) {
        seen.add(item);
        result.push(item);
        if (type === 'single') {
          break;
        }
      }
    }
    return result;
  }

  return typeof input === 'string' && input.length > 0 ? [input] : [];
}

const AccordionRender = forwardRef<HTMLDivElement, AccordionProps>(
  function Accordion(props, forwardedRef) {
    const {
      type = 'single',
      value: valueProp,
      defaultValue,
      onValueChange,
      collapsible = true,
      variant = 'bordered',
      size = 'md',
      radius = 'lg',
      chevronPlacement = 'end',
      disabled = false,
      keepMounted = false,
      loop = true,
      fullWidth = true,
      className,
      children,
      ...restProps
    } = props as AccordionBaseProps & {
      type?: AccordionType;
      value?: string | null | ReadonlyArray<string>;
      defaultValue?: string | null | ReadonlyArray<string>;
      onValueChange?: ((value: string) => void) | ((value: string[]) => void);
      collapsible?: boolean;
    };

    const rootRef = useRef<HTMLDivElement | null>(null);
    const combinedRef = useMemo(() => mergeRefs(rootRef, forwardedRef), [forwardedRef]);

    const isControlled = valueProp !== undefined;
    const [uncontrolledValues, setUncontrolledValues] = useState<string[]>(() =>
      normalizeExpandedValues(defaultValue, type)
    );

    const expandedValues = useMemo(
      () =>
        isControlled
          ? normalizeExpandedValues(valueProp, type)
          : normalizeExpandedValues(uncontrolledValues, type),
      [isControlled, type, uncontrolledValues, valueProp]
    );

    const expandedValuesRef = useRef<string[]>(expandedValues);
    const onValueChangeRef = useRef(onValueChange);

    useIsomorphicLayoutEffect(() => {
      expandedValuesRef.current = expandedValues;
    }, [expandedValues]);

    useIsomorphicLayoutEffect(() => {
      onValueChangeRef.current = onValueChange;
    }, [onValueChange]);

    const isItemExpanded = useCallback(
      (itemValue: string) => expandedValues.includes(itemValue),
      [expandedValues]
    );

    const toggleItem = useCallback(
      (itemValue: string) => {
        if (disabled) {
          return;
        }

        const current = expandedValuesRef.current;
        const isExpanded = current.includes(itemValue);

        if (type === 'multiple') {
          const next = isExpanded
            ? current.filter((val) => val !== itemValue)
            : [...current, itemValue];

          if (!isControlled) {
            expandedValuesRef.current = next;
            setUncontrolledValues(next);
          }

          (onValueChangeRef.current as ((value: string[]) => void) | undefined)?.(next);
          return;
        }

        if (isExpanded && !collapsible) {
          return;
        }

        const next = isExpanded ? [] : [itemValue];
        if (!isControlled) {
          expandedValuesRef.current = next;
          setUncontrolledValues(next);
        }

        (onValueChangeRef.current as ((value: string) => void) | undefined)?.(next[0] ?? '');
      },
      [collapsible, disabled, isControlled, type]
    );

    const contextValue = useMemo<AccordionContextValue>(
      () => ({
        type,
        collapsible,
        expandedValues,
        isItemExpanded,
        toggleItem,
        disabled,
        variant,
        size,
        radius,
        chevronPlacement,
        keepMounted,
        loop,
        rootRef,
      }),
      [
        chevronPlacement,
        collapsible,
        disabled,
        expandedValues,
        isItemExpanded,
        keepMounted,
        loop,
        radius,
        size,
        toggleItem,
        type,
        variant,
      ]
    );

    return (
      <AccordionContext.Provider value={contextValue}>
        <div
          ref={combinedRef}
          data-type={type}
          data-disabled={disabled ? 'true' : undefined}
          className={cn(
            'insrcl-accordion',
            `insrcl-accordion--${variant}`,
            `insrcl-accordion--size-${size}`,
            `insrcl-accordion--radius-${radius}`,
            fullWidth && 'insrcl-accordion--full-width',
            disabled && 'insrcl-accordion--disabled',
            className
          )}
          {...restProps}
        >
          {children}
        </div>
      </AccordionContext.Provider>
    );
  }
);

export const Accordion = Object.assign(AccordionRender, {
  displayName: 'Accordion',
  Item: AccordionItem,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
}) as unknown as AccordionComponent;
