import { type ReactNode } from 'react';
import { Tag, type TagTone, type TagVariant } from '../Badge/Tag';
import { getOptionText } from './comboboxUtils';
import type { ComboboxOption } from './comboboxTypes';

export function ComboboxClearIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

export function ComboboxChevronIcon() {
  return (
    <svg
      className="insrcl-combobox__chevron"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

export function ComboboxTags({
  selectedOptions,
  resolvedDisabled,
  resolvedReadOnly,
  tagSize,
  tagVariant,
  tagTone,
  tagPill,
  renderTag,
  onRemove,
}: {
  selectedOptions: ReadonlyArray<ComboboxOption>;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  tagSize: 'sm' | 'md';
  tagVariant: TagVariant;
  tagTone: TagTone;
  tagPill: boolean;
  renderTag?: (
    option: ComboboxOption,
    helpers: { onRemove: () => void; disabled: boolean }
  ) => ReactNode;
  onRemove: (value: string) => void;
}) {
  return (
    <>
      {selectedOptions.map((option) => {
        const isTagDisabled = resolvedDisabled || resolvedReadOnly || Boolean(option.disabled);
        if (renderTag) {
          return (
            <span key={option.value} className="insrcl-combobox__tag">
              {renderTag(option, {
                onRemove: () => onRemove(option.value),
                disabled: isTagDisabled,
              })}
            </span>
          );
        }

        return (
          <Tag
            key={option.value}
            size={tagSize}
            variant={tagVariant}
            tone={tagTone}
            pill={tagPill}
            disabled={isTagDisabled}
            dismissible={!isTagDisabled}
            dismissLabel={`Remove ${getOptionText(option)}`}
            onDismiss={(event) => {
              event.stopPropagation();
              onRemove(option.value);
            }}
            className="insrcl-combobox__tag"
          >
            {option.label}
          </Tag>
        );
      })}
    </>
  );
}
