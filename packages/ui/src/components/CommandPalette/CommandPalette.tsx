import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { useControllableState } from '../../hooks/useControllableState';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useKeyboardShortcut, type KeyboardShortcutInput } from '../../hooks/useKeyboardShortcut';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { Portal } from '../../primitives/Portal';
import { VisuallyHidden } from '../../primitives/VisuallyHidden';
import { cn } from '../../utils/cn';
import { SearchIconSvg } from '../../utils/icons';
import { useBackdropDismiss, useTransitionPresence } from '../../utils/presence';
import { assignRef, mergeRefs } from '../../utils/refs';
import {
  CommandPaletteFooter,
  CommandPaletteList,
  findFirstEnabledFlatIndex,
  findLastEnabledFlatIndex,
  findNextEnabledFlatIndex,
} from './CommandPaletteParts';
import type {
  CommandPaletteCloseReason,
  CommandPaletteProps,
  CommandPaletteSize,
} from './commandPaletteTypes';
import {
  filterCommandGroups,
  normalizeCommandGroups,
  type CommandPaletteItem,
} from './commandPaletteUtils';

export type { CommandPaletteCloseReason, CommandPaletteProps, CommandPaletteSize };

interface FlatCommandEntry {
  item: CommandPaletteItem;
  groupId: string;
  labelIndices: number[];
  flatIndex: number;
}

const DEFAULT_SHORTCUTS: ReadonlyArray<KeyboardShortcutInput> = ['Meta+k', 'Ctrl+k'];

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
      onTransitionEnd,
      'aria-label': ariaLabel = 'Command palette',
      ...restProps
    } = props;

    const reactId = useId();
    const dialogId = id ?? `inpsrcl-command-palette-${reactId}`;
    const inputId = `${dialogId}-input`;
    const listboxId = `${dialogId}-listbox`;

    const dialogRef = useRef<HTMLDivElement>(null);
    const internalInputRef = useRef<HTMLInputElement>(null);
    const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

    const [dialogNode, setDialogNode] = useState<HTMLDivElement | null>(null);
    const mergedDialogRef = useCallback(
      (node: HTMLDivElement | null) => {
        dialogRef.current = node;
        setDialogNode(node);
        return assignRef(ref, node);
      },
      [ref]
    );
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
    const presence = useTransitionPresence(isOpen, dialogNode);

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
        if (!isOpen) {
          return;
        }
        onClose?.(reason);
        setIsOpenState(false);
        if (clearQueryOnClose && resolvedQuery.length > 0) {
          setQueryState('');
        }
      },
      [clearQueryOnClose, isOpen, onClose, resolvedQuery.length, setIsOpenState, setQueryState]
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
      enabled: presence.isMounted && lockBodyScroll,
    });

    useFocusTrap(dialogRef, {
      enabled: presence.isMounted && trapFocus && dialogNode !== null,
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
        if (!isOpen || item.disabled) {
          return;
        }
        item.onSelect?.(item);
        onSelect?.(item);
        if (closeOnSelect) {
          closePalette('select');
        }
      },
      [closeOnSelect, closePalette, isOpen, onSelect]
    );

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
      if (!isOpen) {
        return;
      }
      setQueryState(event.target.value);
      setHighlightedIndex(0);
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      if (!isOpen) {
        return;
      }
      let nextIndex: number | null = null;
      if (event.key === 'ArrowDown') {
        nextIndex = findNextEnabledFlatIndex(
          flatEntries,
          highlightedIndex < 0 ? -1 : highlightedIndex,
          1
        );
      } else if (event.key === 'ArrowUp') {
        nextIndex = findNextEnabledFlatIndex(
          flatEntries,
          highlightedIndex <= 0 ? findLastEnabledFlatIndex(flatEntries) + 1 : highlightedIndex,
          -1
        );
      } else if (event.key === 'Home') {
        nextIndex = findFirstEnabledFlatIndex(flatEntries);
      } else if (event.key === 'End') {
        nextIndex = findLastEnabledFlatIndex(flatEntries);
      } else if (event.key === 'Enter') {
        const activeEntry =
          safeHighlightedIndex >= 0 ? flatEntries[safeHighlightedIndex] : undefined;
        if (activeEntry && !activeEntry.item.disabled) {
          event.preventDefault();
          executeCommand(activeEntry.item);
        }
        return;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        setHighlightedIndex(nextIndex);
      }
    };

    const backdropDismissProps = useBackdropDismiss(isOpen && closeOnBackdrop, () =>
      closePalette('backdrop')
    );

    if (!presence.isMounted) {
      return null;
    }

    const activeDescendantId =
      safeHighlightedIndex >= 0 ? `${listboxId}-option-${safeHighlightedIndex}` : undefined;
    const enabledCount = flatEntries.filter((entry) => !entry.item.disabled).length;

    return (
      <Portal container={portalContainer} disabled={disablePortal}>
        <div
          className={cn('inpsrcl-command-palette-backdrop', backdropClassName)}
          data-inpsrcl-command-palette-backdrop=""
          {...presence.attrs}
          {...backdropDismissProps}
        >
          <div
            {...restProps}
            ref={mergedDialogRef}
            id={dialogId}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            {...presence.attrs}
            onTransitionEnd={presence.bindTransitionEnd(onTransitionEnd)}
            className={cn(
              'inpsrcl-command-palette',
              `inpsrcl-command-palette--size-${size}`,
              className
            )}
          >
            <VisuallyHidden role="status" aria-live="polite">
              {enabledCount === 0
                ? 'No commands found'
                : `${enabledCount} ${enabledCount === 1 ? 'command' : 'commands'} available`}
            </VisuallyHidden>

            <div className="inpsrcl-command-palette__search">
              <SearchIconSvg className="inpsrcl-command-palette__search-icon" />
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
                className="inpsrcl-command-palette__input"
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
                  className="inpsrcl-command-palette__clear"
                >
                  ×
                </button>
              ) : null}
              <kbd className="inpsrcl-command-palette__esc-badge" aria-hidden="true">
                ESC
              </kbd>
            </div>

            <CommandPaletteList
              listboxId={listboxId}
              filteredGroups={filteredGroups}
              emptyMessage={emptyMessage}
              emptyDescription={emptyDescription}
              safeHighlightedIndex={safeHighlightedIndex}
              optionRefs={optionRefs}
              highlightMatches={highlightMatches}
              resolvedQuery={resolvedQuery}
              renderItem={renderItem}
              onHighlight={setHighlightedIndex}
              onExecute={executeCommand}
            />

            <CommandPaletteFooter footer={footer} showFooterHints={showFooterHints} />
          </div>
        </div>
      </Portal>
    );
  }
);

CommandPalette.displayName = 'CommandPalette';
