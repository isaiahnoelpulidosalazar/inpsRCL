import type { ReactNode } from 'react';

export type SliderSize = 'sm' | 'md' | 'lg';

export type SliderTone = 'accent' | 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export type SliderOrientation = 'horizontal' | 'vertical';

export interface SliderMark {
  /** Numeric value along `[min, max]` where the mark appears. */
  value: number;
  /** Optional caption rendered at the mark position. */
  label?: ReactNode;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (min >= max) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

export function getStepPrecision(step: number): number {
  if (!Number.isFinite(step) || step <= 0) {
    return 0;
  }
  const str = step.toString();
  const expIndex = str.indexOf('e-');
  if (expIndex !== -1) {
    return Number.parseInt(str.slice(expIndex + 2), 10) || 0;
  }
  const dotIndex = str.indexOf('.');
  return dotIndex === -1 ? 0 : str.length - dotIndex - 1;
}

export function snapValueToStep(value: number, min: number, max: number, step: number): number {
  const clamped = clampNumber(value, min, max);
  if (!Number.isFinite(step) || step <= 0) {
    return clamped;
  }
  const steps = Math.round((clamped - min) / step);
  const precision = Math.max(getStepPrecision(step), getStepPrecision(min));
  const snapped = Number((min + steps * step).toFixed(precision));
  return clampNumber(snapped, min, max);
}

export function valueToPercent(value: number, min: number, max: number): number {
  if (max <= min) {
    return 0;
  }
  return ((clampNumber(value, min, max) - min) / (max - min)) * 100;
}

export function clientPointToSliderValue(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'>,
  orientation: SliderOrientation,
  min: number,
  max: number,
  step: number
): number {
  let ratio: number;
  if (orientation === 'vertical') {
    if (rect.height <= 0) {
      return min;
    }
    ratio = (rect.bottom - clientY) / rect.height;
  } else {
    if (rect.width <= 0) {
      return min;
    }
    ratio = (clientX - rect.left) / rect.width;
  }
  const clampedRatio = Math.min(Math.max(ratio, 0), 1);
  return snapValueToStep(min + clampedRatio * (max - min), min, max, step);
}

export function mergeDescribedBy(...sources: Array<string | undefined>): string | undefined {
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
