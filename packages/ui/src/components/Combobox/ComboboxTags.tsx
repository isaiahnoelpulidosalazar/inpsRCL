import { type ReactNode } from 'react';
import { ChevronDownIconSvg, CloseIconSvg } from '../../utils/icons';
import { Tag, type TagTone, type TagVariant } from '../Badge/Tag';
import { getOptionText } from './comboboxUtils';
import type { ComboboxOption } from './comboboxTypes';

export function ComboboxClearIcon() {
  return <CloseIconSvg size={12} strokeWidth="2" />;
}

export function ComboboxChevronIcon() {
  return <ChevronDownIconSvg className="inpsrcl-combobox__chevron" />;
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
            <span key={option.value} className="inpsrcl-combobox__tag">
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
            className="inpsrcl-combobox__tag"
          >
            {option.label}
          </Tag>
        );
      })}
    </>
  );
}
