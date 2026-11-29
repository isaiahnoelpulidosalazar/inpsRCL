export function mergeNumberInputDescribedBy(
  a: string | undefined,
  b: string | undefined
): string | undefined {
  const tokens: string[] = [];
  for (const source of [a, b]) {
    if (!source) continue;
    for (const part of source.trim().split(/\s+/)) {
      if (part && !tokens.includes(part)) {
        tokens.push(part);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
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

export function clampNumeric(value: number, min: number, max: number): number {
  let result = value;
  if (Number.isFinite(min) && result < min) {
    result = min;
  }
  if (Number.isFinite(max) && result > max) {
    result = max;
  }
  return result;
}

export function roundToPrecision(value: number, precision: number): number {
  const safePrecision = Math.max(0, Math.min(20, Math.trunc(precision)));
  const rounded = Number(value.toFixed(safePrecision));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function defaultParseNumeric(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-' || trimmed === '+' || trimmed === '.' || trimmed === '-.') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatNumericText(
  value: number | null,
  explicitPrecision: number | undefined,
  inferredPrecision: number
): string {
  if (value === null || !Number.isFinite(value)) {
    return '';
  }
  if (explicitPrecision !== undefined) {
    const safePrecision = Math.max(0, Math.min(20, Math.trunc(explicitPrecision)));
    return value.toFixed(safePrecision);
  }
  return String(roundToPrecision(value, inferredPrecision));
}
