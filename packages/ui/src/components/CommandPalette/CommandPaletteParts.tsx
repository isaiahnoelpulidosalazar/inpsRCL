import { Fragment, type MutableRefObject, type ReactNode } from 'react';
import { cn } from '../../utils/cn';
import type { CommandPaletteItem, FilteredCommandPaletteGroup } from './commandPaletteUtils';

interface FlatEntryLike {
  item: CommandPaletteItem;
}

function renderHighlightedLabel(label: string, indices: number[]): ReactNode {
  if (indices.length === 0) {
    return label;
  }

  const indexSet = new Set(indices);
  const parts: ReactNode[] = [];
  let start = 0;
  let active = indexSet.has(0);

  for (let i = 1; i <= label.length; i += 1) {
    const next = i < label.length ? indexSet.has(i) : !active;
    if (next !== active) {
      const slice = label.slice(start, i);
      parts.push(
        active ? (
          <mark key={`m-${i}`} className="inpsrcl-command-palette__match">
            {slice}
          </mark>
        ) : (
          <Fragment key={`t-${i}`}>{slice}</Fragment>
        )
      );
      start = i;
      active = next;
    }
  }

  return parts;
}

export function findFirstEnabledFlatIndex(entries: ReadonlyArray<FlatEntryLike>): number {
  return entries.findIndex((entry) => !entry.item.disabled);
}

export function findLastEnabledFlatIndex(entries: ReadonlyArray<FlatEntryLike>): number {
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    if (!entries[i]?.item.disabled) {
      return i;
    }
  }
  return -1;
}

export function findNextEnabledFlatIndex(
  entries: ReadonlyArray<FlatEntryLike>,
  currentIndex: number,
  step: 1 | -1
): number {
  const total = entries.length;
  let cursor = currentIndex;
  for (let i = 0; i < total; i += 1) {
    cursor = (cursor + step + total) % total;
    if (!entries[cursor]?.item.disabled) {
      return cursor;
    }
  }

  return -1;
}

export function CommandPaletteList({
  listboxId,
  filteredGroups,
  emptyMessage,
  emptyDescription,
  safeHighlightedIndex,
  optionRefs,
  highlightMatches,
  resolvedQuery,
  renderItem,
  onHighlight,
  onExecute,
}: {
  listboxId: string;
  filteredGroups: ReadonlyArray<FilteredCommandPaletteGroup>;
  emptyMessage: ReactNode;
  emptyDescription?: ReactNode;
  safeHighlightedIndex: number;
  optionRefs: MutableRefObject<Array<HTMLDivElement | null>>;
  highlightMatches: boolean;
  resolvedQuery: string;
  renderItem?: (
    item: CommandPaletteItem,
    state: { highlighted: boolean; disabled: boolean; matchedIndices: number[] }
  ) => ReactNode;
  onHighlight: (index: number) => void;
  onExecute: (item: CommandPaletteItem) => void;
}) {
  let runningFlatIndex = 0;

  return (
    <div
      id={listboxId}
      role="listbox"
      aria-label="Commands"
      className="inpsrcl-command-palette__list"
    >
      {filteredGroups.length === 0 ? (
        <div className="inpsrcl-command-palette__empty">
          <div className="inpsrcl-command-palette__empty-title">{emptyMessage}</div>
          {emptyDescription !== undefined && emptyDescription !== null ? (
            <div className="inpsrcl-command-palette__empty-description">{emptyDescription}</div>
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
              className="inpsrcl-command-palette__group"
            >
              <div
                id={groupHeadingId}
                role="presentation"
                className="inpsrcl-command-palette__group-heading"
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
                        onHighlight(optionIndex);
                      }
                    }}
                    onClick={() => {
                      if (!isDisabled) {
                        onExecute(item);
                      }
                    }}
                    className={cn(
                      'inpsrcl-command-palette__option',
                      isHighlighted && 'inpsrcl-command-palette__option--highlighted',
                      isDisabled && 'inpsrcl-command-palette__option--disabled'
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
                          <span className="inpsrcl-command-palette__option-icon" aria-hidden="true">
                            {item.icon}
                          </span>
                        ) : null}

                        <span className="inpsrcl-command-palette__option-content">
                          <span className="inpsrcl-command-palette__option-label">
                            {highlightMatches && resolvedQuery.trim().length > 0
                              ? renderHighlightedLabel(item.label, labelIndices)
                              : item.label}
                          </span>
                          {item.description ? (
                            <span className="inpsrcl-command-palette__option-description">
                              {item.description}
                            </span>
                          ) : null}
                        </span>

                        {shortcutTokens.length > 0 ? (
                          <span className="inpsrcl-command-palette__shortcuts" aria-hidden="true">
                            {shortcutTokens.map((token, tokenIdx) => (
                              <kbd
                                key={`${item.id}-kbd-${tokenIdx}`}
                                className="inpsrcl-command-palette__kbd"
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
  );
}

export function CommandPaletteFooter({
  footer,
  showFooterHints,
}: {
  footer?: ReactNode;
  showFooterHints: boolean;
}) {
  const hasCustomFooter = footer !== undefined && footer !== null && footer !== false;

  if (!hasCustomFooter && !showFooterHints) {
    return null;
  }

  return (
    <div className="inpsrcl-command-palette__footer">
      {hasCustomFooter ? (
        footer
      ) : (
        <div className="inpsrcl-command-palette__hints" aria-hidden="true">
          <span className="inpsrcl-command-palette__hint">
            <kbd className="inpsrcl-command-palette__kbd">↑</kbd>
            <kbd className="inpsrcl-command-palette__kbd">↓</kbd>
            <span>Navigate</span>
          </span>
          <span className="inpsrcl-command-palette__hint">
            <kbd className="inpsrcl-command-palette__kbd">↵</kbd>
            <span>Execute</span>
          </span>
          <span className="inpsrcl-command-palette__hint">
            <kbd className="inpsrcl-command-palette__kbd">Esc</kbd>
            <span>Close</span>
          </span>
        </div>
      )}
    </div>
  );
}
