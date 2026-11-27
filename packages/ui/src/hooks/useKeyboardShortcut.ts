import { useEffect, useLayoutEffect, useRef } from 'react';

export type KeyboardShortcutEventType = 'keydown' | 'keyup';

export interface KeyboardShortcutCombo {
  /** Target `KeyboardEvent.key` value (case-insensitive for letters and named keys). */
  key: string;
  /** Require `event.ctrlKey`. Defaults to `false`. */
  ctrlKey?: boolean;
  /** Require `event.metaKey`. Defaults to `false`. */
  metaKey?: boolean;
  /** Require `event.altKey`. Defaults to `false`. */
  altKey?: boolean;
  /** Require `event.shiftKey`. Defaults to `false`. */
  shiftKey?: boolean;
  /** Cross-platform primary modifier (`metaKey` on Apple platforms, `ctrlKey` elsewhere). */
  modKey?: boolean;
}

export type KeyboardShortcutInput = string | KeyboardShortcutCombo;

export type KeyboardShortcutHandler = (event: KeyboardEvent) => void;

export interface UseKeyboardShortcutOptions {
  /** Whether the shortcut listener is active. Defaults to `true`. */
  enabled?: boolean;
  /** Keyboard event phase to listen on. Defaults to `'keydown'`. */
  eventType?: KeyboardShortcutEventType;
  /** Whether to attach the listener in the capture phase. Defaults to `false`. */
  capture?: boolean;
  /** Whether to call `event.preventDefault()` when the shortcut matches. Defaults to `true`. */
  preventDefault?: boolean;
  /** Whether to call `event.stopPropagation()` when the shortcut matches. Defaults to `false`. */
  stopPropagation?: boolean;
  /** Ignore events dispatched from `input`, `textarea`, `select`, or `contenteditable` elements. Defaults to `true`. */
  ignoreInputs?: boolean;
  /** Allow shortcuts holding `ctrlKey`, `metaKey`, or `altKey` inside editable elements when `ignoreInputs` is true. Defaults to `false`. */
  allowModifiersInInputs?: boolean;
  /** Ignore auto-repeat keydown events (`event.repeat`). Defaults to `false`. */
  ignoreRepeat?: boolean;
  /** Explicit override for whether `mod`/`modKey` maps to `metaKey` (`true`) or `ctrlKey` (`false`). */
  useMetaForMod?: boolean;
  /** Document or element target to attach the listener to. Defaults to global `document`. */
  target?: Document | HTMLElement | null;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const platform = navigator.platform || navigator.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(platform);
}

function normalizeKeyName(key: string): string {
  const lower = key.toLowerCase();
  if (lower === 'space' || lower === 'spacebar') {
    return ' ';
  }
  if (lower === 'esc') {
    return 'escape';
  }
  return lower;
}

export function parseKeyboardShortcut(shortcut: KeyboardShortcutInput): KeyboardShortcutCombo {
  if (typeof shortcut !== 'string') {
    return {
      key: shortcut.key,
      ctrlKey: Boolean(shortcut.ctrlKey),
      metaKey: Boolean(shortcut.metaKey),
      altKey: Boolean(shortcut.altKey),
      shiftKey: Boolean(shortcut.shiftKey),
      modKey: Boolean(shortcut.modKey),
    };
  }

  const trimmed = shortcut.trim();
  const hasTrailingPlus = trimmed === '+' || trimmed.endsWith('++');
  const rawParts = trimmed
    .split('+')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  let ctrlKey = false;
  let metaKey = false;
  let altKey = false;
  let shiftKey = false;
  let modKey = false;
  let key = hasTrailingPlus ? '+' : '';

  const modifierTokens = hasTrailingPlus ? rawParts : rawParts.slice(0, -1);
  if (!hasTrailingPlus && rawParts.length > 0) {
    key = rawParts[rawParts.length - 1] ?? '';
  }

  for (const token of modifierTokens) {
    switch (token.toLowerCase()) {
      case 'ctrl':
      case 'control':
        ctrlKey = true;
        break;
      case 'meta':
      case 'cmd':
      case 'command':
      case 'win':
      case 'super':
        metaKey = true;
        break;
      case 'alt':
      case 'opt':
      case 'option':
        altKey = true;
        break;
      case 'shift':
        shiftKey = true;
        break;
      case 'mod':
        modKey = true;
        break;
      default:
        break;
    }
  }

  return {
    key: key.toLowerCase() === 'space' ? ' ' : key,
    ctrlKey,
    metaKey,
    altKey,
    shiftKey,
    modKey,
  };
}

export function matchesKeyboardShortcut(
  event: KeyboardEvent,
  shortcut: KeyboardShortcutInput,
  useMetaForMod?: boolean
): boolean {
  const combo = parseKeyboardShortcut(shortcut);
  if (!combo.key) {
    return false;
  }

  const expectedKey = normalizeKeyName(combo.key);
  const actualKey = normalizeKeyName(event.key);
  if (actualKey !== expectedKey) {
    return false;
  }

  const preferMeta = useMetaForMod ?? isApplePlatform();
  const expectCtrl = Boolean(combo.ctrlKey || (combo.modKey && !preferMeta));
  const expectMeta = Boolean(combo.metaKey || (combo.modKey && preferMeta));
  const expectAlt = Boolean(combo.altKey);
  const expectShift = Boolean(combo.shiftKey);

  return (
    event.ctrlKey === expectCtrl &&
    event.metaKey === expectMeta &&
    event.altKey === expectAlt &&
    event.shiftKey === expectShift
  );
}

export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName;
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }

  if (target.isContentEditable) {
    return true;
  }

  return Boolean(target.closest('[contenteditable="true"], [contenteditable=""]'));
}

export function useKeyboardShortcut(
  shortcut: KeyboardShortcutInput | ReadonlyArray<KeyboardShortcutInput>,
  handler: KeyboardShortcutHandler,
  options: UseKeyboardShortcutOptions = {}
): void {
  const {
    enabled = true,
    eventType = 'keydown',
    capture = false,
    preventDefault = true,
    stopPropagation = false,
    ignoreInputs = true,
    allowModifiersInInputs = false,
    ignoreRepeat = false,
    useMetaForMod,
    target,
  } = options;

  const shortcutRef = useRef(shortcut);
  const handlerRef = useRef(handler);

  useIsomorphicLayoutEffect(() => {
    shortcutRef.current = shortcut;
  }, [shortcut]);

  useIsomorphicLayoutEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const eventTarget =
      target === undefined ? (typeof document !== 'undefined' ? document : null) : target;

    if (!eventTarget) {
      return undefined;
    }

    const handleKeyEvent = (event: Event) => {
      if (!(event instanceof KeyboardEvent)) {
        return;
      }

      if (event.isComposing) {
        return;
      }

      if (ignoreRepeat && event.repeat) {
        return;
      }

      if (ignoreInputs && isEditableEventTarget(event.target)) {
        const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
        if (!allowModifiersInInputs || !hasModifier) {
          return;
        }
      }

      const shortcuts = Array.isArray(shortcutRef.current)
        ? shortcutRef.current
        : [shortcutRef.current];

      const matched = shortcuts.some((entry) =>
        matchesKeyboardShortcut(event, entry, useMetaForMod)
      );

      if (!matched) {
        return;
      }

      if (preventDefault) {
        event.preventDefault();
      }

      if (stopPropagation) {
        event.stopPropagation();
      }

      handlerRef.current(event);
    };

    eventTarget.addEventListener(eventType, handleKeyEvent, { capture });

    return () => {
      eventTarget.removeEventListener(eventType, handleKeyEvent, { capture });
    };
  }, [
    enabled,
    eventType,
    capture,
    preventDefault,
    stopPropagation,
    ignoreInputs,
    allowModifiersInInputs,
    ignoreRepeat,
    useMetaForMod,
    target,
  ]);
}
