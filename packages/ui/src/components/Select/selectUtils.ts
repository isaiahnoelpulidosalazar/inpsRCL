import type { SelectOption } from './selectTypes';

export function mergeSelectDescribedBy(...sources: Array<string | undefined>): string | undefined {
  const tokens: string[] = [];
  for (const source of sources) {
    if (!source) continue;
    for (const part of source.trim().split(/\s+/)) {
      if (part && !tokens.includes(part)) {
        tokens.push(part);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}

export function getOptionText(option: SelectOption): string {
  if (option.textValue !== undefined) {
    return option.textValue;
  }
  if (typeof option.label === 'string' || typeof option.label === 'number') {
    return String(option.label);
  }
  return option.value;
}

export function findFirstEnabledIndex(options: ReadonlyArray<SelectOption>): number {
  return options.findIndex((opt) => !opt.disabled);
}

export function findLastEnabledIndex(options: ReadonlyArray<SelectOption>): number {
  for (let i = options.length - 1; i >= 0; i -= 1) {
    if (!options[i]?.disabled) {
      return i;
    }
  }
  return -1;
}

export function findNextEnabledIndex(
  options: ReadonlyArray<SelectOption>,
  currentIndex: number,
  step: 1 | -1
): number {
  if (options.length === 0) {
    return -1;
  }

  let index = currentIndex + step;
  while (index >= 0 && index < options.length) {
    if (!options[index]?.disabled) {
      return index;
    }
    index += step;
  }

  return currentIndex >= 0 && !options[currentIndex]?.disabled
    ? currentIndex
    : findFirstEnabledIndex(options);
}

export function findTypeaheadIndex(
  options: ReadonlyArray<SelectOption>,
  query: string,
  startFromIndex: number
): number {
  const normalized = query.toLowerCase();
  if (!normalized || options.length === 0) {
    return -1;
  }

  const total = options.length;
  for (let offset = 0; offset < total; offset += 1) {
    const idx = (startFromIndex + offset) % total;
    const option = options[idx];
    if (!option || option.disabled) {
      continue;
    }
    const text = getOptionText(option).trim().toLowerCase();
    if (text.startsWith(normalized)) {
      return idx;
    }
  }

  return -1;
}

export function positionSelectMenu(trigger: HTMLElement | null, menu: HTMLElement | null): void {
  if (!trigger || !menu) {
    return;
  }

  const rect = trigger.getBoundingClientRect();
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const gap = 4;

  menu.style.minWidth = `${Math.max(rect.width, 0)}px`;
  menu.style.left = `${Math.max(8, Math.min(rect.left, viewportWidth - rect.width - 8))}px`;

  const menuHeight = menu.offsetHeight || 240;
  const spaceBelow = viewportHeight - rect.bottom - gap;
  const spaceAbove = rect.top - gap;

  if (spaceBelow < menuHeight && spaceAbove > spaceBelow) {
    menu.style.top = `${Math.max(8, rect.top - menuHeight - gap)}px`;
  } else {
    menu.style.top = `${rect.bottom + gap}px`;
  }
}
