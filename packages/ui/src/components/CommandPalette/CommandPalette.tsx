import {
  forwardRef,
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useKeyboardShortcut, type KeyboardShortcutInput } from '../../hooks/useKeyboardShortcut';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { Portal, type PortalContainer } from '../../primitives/Portal';
import { VisuallyHidden } from '../../primitives/VisuallyHidden';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/refs';
import {
  filterCommandGroups,
  normalizeCommandGroups,
  type CommandPaletteGroup,
  type CommandPaletteItem,
} from './commandPaletteUtils';

export type CommandPaletteSize = 'sm' | 'md' | 'lg';

export type CommandPaletteCloseReason =
  'escape' | 'backdrop' | 'select' | 'shortcut' | 'close-button';

export interface CommandPaletteProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'onSelect' | 'children'
> {
  /** Grouped command sections rendered inside the palette. */
  groups?: ReadonlyArray<CommandPaletteGroup>;
  /** Flat list of commands (optionally specifying `group` strings). Merged with `groups` if both are supplied. */
  items?: ReadonlyArray<CommandPaletteItem>;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Callback fired whenever open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Optional callback fired with the specific dismissal reason when closing. */
  onClose?: (reason: CommandPaletteCloseReason) => void;
  /** Controlled search query string. */
  query?: string;
  /** Initial search query for uncontrolled usage. Defaults to `''`. */
  defaultQuery?: string;
  /** Callback fired whenever the search query changes. */
  onQueryChange?: (query: string) => void;
  /** Callback fired whenever an enabled command is executed via Enter or click. */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Enable global `Cmd+K` / `Ctrl+K` keyboard shortcut listener. Defaults to `true`. */
  enableShortcut?: boolean;
  /** Custom shortcut or list of shortcuts to trigger the palette. Defaults to `['Meta+k', 'Ctrl+k']`. */
  shortcut?: KeyboardShortcutInput | ReadonlyArray<KeyboardShortcutInput>;
  /** Toggle palette closed when the trigger shortcut is pressed while open. Defaults to `true`. */
  toggleOnShortcut?: boolean;
  /** Close the palette immediately after executing a command. Defaults to `true`. */
  closeOnSelect?: boolean;
  /** Close the palette when pressing Escape. Defaults to `true`. */
  closeOnEscape?: boolean;
  /** Close the palette when clicking the backdrop overlay. Defaults to `true`. */
  closeOnBackdrop?: boolean;
  /** Clear the search query whenever the palette closes. Defaults to `true`. */
  clearQueryOnClose?: boolean;
  /** Lock document body scrolling while open. Defaults to `true`. */
  lockBodyScroll?: boolean;
  /** Trap keyboard Tab focus inside the open palette dialog. Defaults to `true`. */
  trapFocus?: boolean;
  /** Restore focus to the previously focused element on close. Defaults to `true`. */
  restoreFocus?: boolean;
  /** Explicit element or ref to focus when the palette closes. */
  returnFocusTo?: HTMLElement | RefObject<HTMLElement | null> | null;
  /** Dialog width preset. Defaults to `'md'`. */
  size?: CommandPaletteSize;
  /** Search input placeholder text. Defaults to `'Type a command or search...'`. */
  placeholder?: string;
  /** Accessible `aria-label` for the search input. Defaults to `'Search commands'`. */
  searchLabel?: string;
  /** Heading used for ungrouped `items` when no `group` property is set. Defaults to `'Commands'`. */
  defaultGroupHeading?: ReactNode;
  /** Custom filter predicate overriding the built-in fuzzy scorer. */
  filterItem?: (item: CommandPaletteItem, query: string) => boolean;
  /** Sort matched groups and items by descending fuzzy relevance score. Defaults to `true`. */
  sortByScore?: boolean;
  /** Highlight matched characters inside command labels when searching. Defaults to `true`. */
  highlightMatches?: boolean;
  /** Title shown when no commands match the current query. Defaults to `'No matching commands'`. */
  emptyMessage?: ReactNode;
  /** Optional secondary description shown below `emptyMessage`. */
  emptyDescription?: ReactNode;
  /** Optional custom renderer for each command item row. */
  renderItem?: (
    item: CommandPaletteItem,
    state: { highlighted: boolean; disabled: boolean; matchedIndices: number[] }
  ) => ReactNode;
  /** Show subtle keyboard navigation hints in the footer. Defaults to `true`. */
  showFooterHints?: boolean;
  /** Optional custom footer content (replaces default footer hints when provided). */
  footer?: ReactNode;
  /** Custom mount node or ref passed to `Portal`. Defaults to `document.body`. */
  portalContainer?: PortalContainer;
  /** Render inline instead of inside a `Portal`. Defaults to `false`. */
  disablePortal?: boolean;
  /** Optional class name applied to the outer backdrop overlay container. */
  backdropClassName?: string;
  /** Optional ref forwarded to the internal search `<input>` element. */
  inputRef?: RefObject<HTMLInputElement | null>;
}

interface FlatCommandEntry {
  item: CommandPaletteItem;
  groupId: string;
  labelIndices: number[];
  flatIndex: number;
}

const DEFAULT_SHORTCUTS: ReadonlyArray<KeyboardShortcutInput> = ['Meta+k', 'Ctrl+k'];

function SearchIcon() {
  return (
    <svg
      className="insrcl-command-palette__search-icon"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10.5 10.5L13.5 13.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function renderHighlightedLabel(label: string, indices: number[]): ReactNode {
  if (indices.length === 0) {
    return label;
  }

  const indexSet = new Set(indices);
  const parts: ReactNode[] = [];
  let buffer = '';
  let bufferHighlighted = false;

  for (let i = 0; i < label.length; i += 1) {
    const isMatched = indexSet.has(i);
    if (i === 0) {
      buffer = label[i] ?? '';
      bufferHighlighted = isMatched;
      continue;
    }

    if (isMatched === bufferHighlighted) {
      buffer += label[i] ?? '';
    } else {
      parts.push(
        bufferHighlighted ? (
          <mark key={`m-${i}`} className="insrcl-command-palette__match">
            {buffer}
          </mark>
        ) : (
          <Fragment key={`t-${i}`}>{buffer}</Fragment>
        )
      );
      buffer = label[i] ?? '';
      bufferHighlighted = isMatched;
    }
  }

  if (buffer.length > 0) {
    parts.push(
      bufferHighlighted ? (
        <mark key="m-end" className="insrcl-command-palette__match">
          {buffer}
        </mark>
      ) : (
        <Fragment key="t-end">{buffer}</Fragment>
      )
    );
  }

  return parts;
}

function findFirstEnabledFlatIndex(entries: ReadonlyArray<FlatCommandEntry>): number {
  return entries.findIndex((entry) => !entry.item.disabled);
}

function findLastEnabledFlatIndex(entries: ReadonlyArray<FlatCommandEntry>): number {
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    if (!entries[i]?.item.disabled) {
      return i;
    }
  }
  return -1;
}

function findNextEnabledFlatIndex(
  entries: ReadonlyArray<FlatCommandEntry>,
  currentIndex: number,
  step: 1 | -1
): number {
  const total = entries.length;
  if (total === 0) {
    return -1;
  }

  const hasAnyEnabled = entries.some((entry) => !entry.item.disabled);
  if (!hasAnyEnabled) {
    return -1;
  }

  let cursor = currentIndex;
  for (let i = 0; i < total; i += 1) {
    cursor = (cursor + step + total) % total;
    if (!entries[cursor]?.item.disabled) {
      return cursor;
    }
  }

  return -1;
}

export const CommandPalette = forwardRef<HTMLDivElement, CommandPaletteProps>(
  function CommandPalette(props, ref) {
    const {
      groups = [],
      items = [],
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      onClose,
      query: queryProp,
      defaultQuery = '',
      onQueryChange,
      onSelect,
      enableShortcut = true,
      shortcut = DEFAULT_SHORTCUTS,
      toggleOnShortcut = true,
      closeOnSelect = true,
      closeOnEscape = true,
      closeOnBackdrop = true,
      clearQueryOnClose = true,
      lockBodyScroll = true,
      trapFocus = true,
      restoreFocus = true,
      returnFocusTo,
      size = 'md',
      placeholder = 'Type a command or search...',
      searchLabel = 'Search commands',
      defaultGroupHeading = 'Commands',
      filterItem,
      sortByScore = true,
      highlightMatches = true,
      emptyMessage = 'No matching commands',
      emptyDescription,
      renderItem,
      showFooterHints = true,
      footer,
      portalContainer,
      disablePortal = false,
      backdropClassName,
      inputRef: inputRefProp,
      id,
      className,
      'aria-label': ariaLabel = 'Command palette',
      ...restProps
    } = props;

    const reactId = useId();
    const dialogId = id ?? `insrcl-command-palette-${reactId}`;
    const inputId = `${dialogId}-input`;
    const listboxId = `${dialogId}-listbox`;

    const dialogRef = useRef<HTMLDivElement>(null);
    const internalInputRef = useRef<HTMLInputElement>(null);
    const pointerDownInsideRef = useRef(false);
    const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

    const [dialogNode, setDialogNode] = useState<HTMLDivElement | null>(null);
    const mergedDialogRef = useMemo(() => mergeRefs(dialogRef, setDialogNode, ref), [ref]);
    const mergedInputRef = useMemo(() => mergeRefs(internalInputRef, inputRefProp), [inputRefProp]);

    const [isOpenState, setIsOpenState] = useControllableState<boolean>({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });

    const [queryState, setQueryState] = useControllableState<string>({
      value: queryProp,
      defaultValue: defaultQuery,
      onChange: onQueryChange,
    });

    const [highlightedIndex, setHighlightedIndex] = useState<number>(0);

    const isOpen = Boolean(isOpenState);
    const resolvedQuery = queryState ?? '';

    const normalizedGroups = useMemo(
      () => normalizeCommandGroups(groups, items, defaultGroupHeading),
      [defaultGroupHeading, groups, items]
    );

    const filteredGroups = useMemo(
      () =>
        filterCommandGroups(normalizedGroups, resolvedQuery, {
          filterItem,
          sortByScore,
        }),
      [filterItem, normalizedGroups, resolvedQuery, sortByScore]
    );

    const flatEntries = useMemo<FlatCommandEntry[]>(() => {
      const entries: FlatCommandEntry[] = [];
      let index = 0;
      for (const group of filteredGroups) {
        for (const scored of group.items) {
          entries.push({
            item: scored.item,
            groupId: group.id,
            labelIndices: scored.labelIndices,
            flatIndex: index,
          });
          index += 1;
        }
      }
      return entries;
    }, [filteredGroups]);

    const safeHighlightedIndex = useMemo(() => {
      if (flatEntries.length === 0) {
        return -1;
      }
      const candidate = flatEntries[highlightedIndex];
      if (candidate && !candidate.item.disabled) {
        return highlightedIndex;
      }
      return findFirstEnabledFlatIndex(flatEntries);
    }, [flatEntries, highlightedIndex]);

    const closePalette = useCallback(
      (reason: CommandPaletteCloseReason) => {
        onClose?.(reason);
        setIsOpenState(false);
        if (clearQueryOnClose && resolvedQuery.length > 0) {
          setQueryState('');
        }
      },
      [clearQueryOnClose, onClose, resolvedQuery.length, setIsOpenState, setQueryState]
    );

    const openPalette = useCallback(() => {
      setHighlightedIndex(0);
      setIsOpenState(true);
    }, [setIsOpenState]);

    useKeyboardShortcut(
      shortcut,
      () => {
        if (isOpen) {
          if (toggleOnShortcut) {
            closePalette('shortcut');
          }
        } else {
          openPalette();
        }
      },
      {
        enabled: enableShortcut,
        ignoreInputs: true,
        allowModifiersInInputs: true,
        preventDefault: true,
      }
    );

    useLockBodyScroll({
      enabled: isOpen && lockBodyScroll,
    });

    useFocusTrap(dialogRef, {
      enabled: isOpen && trapFocus && dialogNode !== null,
      initialFocusRef: internalInputRef,
      autoFocus: true,
      restoreFocus,
      returnFocusTo,
    });

    useEscapeKey(
      (event) => {
        event.preventDefault();
        closePalette('escape');
      },
      {
        enabled: isOpen && closeOnEscape,
        preventDefault: false,
      }
    );

    useEffect(() => {
      if (!isOpen || safeHighlightedIndex < 0) {
        return;
      }
      const optionEl = optionRefs.current[safeHighlightedIndex];
      if (optionEl && typeof optionEl.scrollIntoView === 'function') {
        optionEl.scrollIntoView({ block: 'nearest' });
      }
    }, [isOpen, safeHighlightedIndex]);

    const executeCommand = useCallback(
      (item: CommandPaletteItem) => {
        if (item.disabled) {
          return;
        }
        item.onSelect?.(item);
        onSelect?.(item);
        if (closeOnSelect) {
          closePalette('select');
        }
      },
      [closeOnSelect, closePalette, onSelect]
    );

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
      const nextQuery = event.target.value;
      setQueryState(nextQuery);
      setHighlightedIndex(0);
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setHighlightedIndex((prev) =>
          findNextEnabledFlatIndex(flatEntries, prev < 0 ? -1 : prev, 1)
        );
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setHighlightedIndex((prev) =>
          findNextEnabledFlatIndex(
            flatEntries,
            prev <= 0 ? findLastEnabledFlatIndex(flatEntries) + 1 : prev,
            -1
          )
        );
        return;
      }

      if (event.key === 'Home') {
        event.preventDefault();
        setHighlightedIndex(findFirstEnabledFlatIndex(flatEntries));
        return;
      }

      if (event.key === 'End') {
        event.preventDefault();
        setHighlightedIndex(findLastEnabledFlatIndex(flatEntries));
        return;
      }

      if (event.key === 'Enter') {
        const activeEntry =
          safeHighlightedIndex >= 0 ? flatEntries[safeHighlightedIndex] : undefined;
        if (activeEntry && !activeEntry.item.disabled) {
          event.preventDefault();
          executeCommand(activeEntry.item);
        }
      }
    };

    const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
      pointerDownInsideRef.current = event.target !== event.currentTarget;
    };

    const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
      const startedInside = pointerDownInsideRef.current;
      pointerDownInsideRef.current = false;

      if (!closeOnBackdrop || startedInside || event.target !== event.currentTarget) {
        return;
      }
      closePalette('backdrop');
    };

    if (!isOpen) {
      return null;
    }

    const activeDescendantId =
      safeHighlightedIndex >= 0 ? `${listboxId}-option-${safeHighlightedIndex}` : undefined;
    const enabledCount = flatEntries.filter((entry) => !entry.item.disabled).length;
    const hasCustomFooter = footer !== undefined && footer !== null && footer !== false;

    let runningFlatIndex = 0;

    return (
      <Portal container={portalContainer} disabled={disablePortal}>
        <div
          className={cn('insrcl-command-palette-backdrop', backdropClassName)}
          data-insrcl-command-palette-backdrop=""
          onMouseDown={handleBackdropMouseDown}
          onClick={handleBackdropClick}
        >
          <div
            {...restProps}
            ref={mergedDialogRef}
            id={dialogId}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            className={cn(
              'insrcl-command-palette',
              `insrcl-command-palette--size-${size}`,
              className
            )}
          >
            <VisuallyHidden role="status" aria-live="polite">
              {enabledCount === 0
                ? 'No commands found'
                : `${enabledCount} ${enabledCount === 1 ? 'command' : 'commands'} available`}
            </VisuallyHidden>

            <div className="insrcl-command-palette__search">
              <SearchIcon />
              <input
                ref={mergedInputRef}
                id={inputId}
                type="search"
                role="combobox"
                autoComplete="off"
                spellCheck={false}
                aria-label={searchLabel}
                aria-autocomplete="list"
                aria-expanded={true}
                aria-controls={listboxId}
                aria-activedescendant={activeDescendantId}
                placeholder={placeholder}
                value={resolvedQuery}
                onChange={handleInputChange}
                onKeyDown={handleInputKeyDown}
                className="insrcl-command-palette__input"
              />
              {resolvedQuery.length > 0 ? (
                <button
                  type="button"
                  aria-label="Clear command search"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setQueryState('');
                    setHighlightedIndex(0);
                    internalInputRef.current?.focus();
                  }}
                  className="insrcl-command-palette__clear"
                >
                  ×
                </button>
              ) : null}
              <kbd className="insrcl-command-palette__esc-badge" aria-hidden="true">
                ESC
              </kbd>
            </div>

            <div
              id={listboxId}
              role="listbox"
              aria-label="Commands"
              className="insrcl-command-palette__list"
            >
              {filteredGroups.length === 0 ? (
                <div className="insrcl-command-palette__empty">
                  <div className="insrcl-command-palette__empty-title">{emptyMessage}</div>
                  {emptyDescription !== undefined && emptyDescription !== null ? (
                    <div className="insrcl-command-palette__empty-description">
                      {emptyDescription}
                    </div>
                  ) : null}
                </div>
              ) : (
                filteredGroups.map((group) => {
                  const groupHeadingId = `${listboxId}-group-${group.id}`;
                  return (
                    <div
                      key={group.id}
                      role="group"
                      aria-labelledby={group.ariaLabel ? undefined : groupHeadingId}
                      aria-label={group.ariaLabel}
                      className="insrcl-command-palette__group"
                    >
                      <div
                        id={groupHeadingId}
                        role="presentation"
                        className="insrcl-command-palette__group-heading"
                      >
                        {group.heading}
                      </div>

                      {group.items.map((scored) => {
                        const optionIndex = runningFlatIndex;
                        runningFlatIndex += 1;

                        const { item, labelIndices } = scored;
                        const isHighlighted = safeHighlightedIndex === optionIndex;
                        const isDisabled = Boolean(item.disabled);
                        const shortcutTokens =
                          item.shortcut === undefined
                            ? []
                            : Array.isArray(item.shortcut)
                              ? item.shortcut
                              : [item.shortcut];

                        return (
                          <div
                            key={item.id}
                            ref={(node) => {
                              optionRefs.current[optionIndex] = node;
                            }}
                            id={`${listboxId}-option-${optionIndex}`}
                            role="option"
                            aria-selected={isHighlighted}
                            aria-disabled={isDisabled ? true : undefined}
                            data-highlighted={isHighlighted ? 'true' : undefined}
                            data-command-id={item.id}
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseEnter={() => {
                              if (!isDisabled) {
                                setHighlightedIndex(optionIndex);
                              }
                            }}
                            onClick={() => {
                              if (!isDisabled) {
                                executeCommand(item);
                              }
                            }}
                            className={cn(
                              'insrcl-command-palette__option',
                              isHighlighted && 'insrcl-command-palette__option--highlighted',
                              isDisabled && 'insrcl-command-palette__option--disabled'
                            )}
                          >
                            {renderItem ? (
                              renderItem(item, {
                                highlighted: isHighlighted,
                                disabled: isDisabled,
                                matchedIndices: labelIndices,
                              })
                            ) : (
                              <>
                                {item.icon ? (
                                  <span
                                    className="insrcl-command-palette__option-icon"
                                    aria-hidden="true"
                                  >
                                    {item.icon}
                                  </span>
                                ) : null}

                                <span className="insrcl-command-palette__option-content">
                                  <span className="insrcl-command-palette__option-label">
                                    {highlightMatches && resolvedQuery.trim().length > 0
                                      ? renderHighlightedLabel(item.label, labelIndices)
                                      : item.label}
                                  </span>
                                  {item.description ? (
                                    <span className="insrcl-command-palette__option-description">
                                      {item.description}
                                    </span>
                                  ) : null}
                                </span>

                                {shortcutTokens.length > 0 ? (
                                  <span
                                    className="insrcl-command-palette__shortcuts"
                                    aria-hidden="true"
                                  >
                                    {shortcutTokens.map((token, tokenIdx) => (
                                      <kbd
                                        key={`${item.id}-kbd-${tokenIdx}`}
                                        className="insrcl-command-palette__kbd"
                                      >
                                        {token}
                                      </kbd>
                                    ))}
                                  </span>
                                ) : null}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {hasCustomFooter || showFooterHints ? (
              <div className="insrcl-command-palette__footer">
                {hasCustomFooter ? (
                  footer
                ) : (
                  <div className="insrcl-command-palette__hints" aria-hidden="true">
                    <span className="insrcl-command-palette__hint">
                      <kbd className="insrcl-command-palette__kbd">↑</kbd>
                      <kbd className="insrcl-command-palette__kbd">↓</kbd>
                      <span>Navigate</span>
                    </span>
                    <span className="insrcl-command-palette__hint">
                      <kbd className="insrcl-command-palette__kbd">↵</kbd>
                      <span>Execute</span>
                    </span>
                    <span className="insrcl-command-palette__hint">
                      <kbd className="insrcl-command-palette__kbd">Esc</kbd>
                      <span>Close</span>
                    </span>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </Portal>
    );
  }
);

CommandPalette.displayName = 'CommandPalette';
