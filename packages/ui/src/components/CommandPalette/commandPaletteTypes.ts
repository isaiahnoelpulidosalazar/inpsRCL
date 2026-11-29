import type { HTMLAttributes, ReactNode, RefObject } from 'react';
import type { KeyboardShortcutInput } from '../../hooks/useKeyboardShortcut';
import type { PortalContainer } from '../../primitives/Portal';
import type { CommandPaletteGroup, CommandPaletteItem } from './commandPaletteUtils';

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
