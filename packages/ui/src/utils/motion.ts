import { useEffect, useLayoutEffect } from 'react';

export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function parseCssTimeMs(value: string | undefined): number {
  if (!value) {
    return 0;
  }

  let maxMs = 0;
  for (const part of value.split(',')) {
    const trimmed = part.trim();
    const numeric = Number.parseFloat(trimmed);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      continue;
    }

    const ms = trimmed.endsWith('ms') ? numeric : trimmed.endsWith('s') ? numeric * 1000 : 0;
    if (ms > maxMs) {
      maxMs = ms;
    }
  }

  return maxMs;
}

export function getElementMotionDurationMs(element: HTMLElement | null): number {
  if (
    !element ||
    typeof window === 'undefined' ||
    element.closest("[data-inpsrcl-reduced-motion='reduce']") ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  ) {
    return 0;
  }

  const style = window.getComputedStyle(element);
  const maxMs = Math.max(
    parseCssTimeMs(style.transitionDuration),
    parseCssTimeMs(style.animationDuration)
  );

  // Reduced-motion stylesheet overrides clamp durations to 0.001ms.
  return maxMs > 5 ? maxMs : 0;
}
