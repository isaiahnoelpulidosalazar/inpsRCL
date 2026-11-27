export type ClassDictionary = Record<string, boolean | null | undefined>;

export type ClassValue =
  string | number | boolean | null | undefined | ClassDictionary | readonly ClassValue[];

function appendClassValue(value: ClassValue, tokens: string[]): void {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length > 0) {
      tokens.push(trimmed);
    }
    return;
  }

  if (typeof value === 'number') {
    if (Number.isFinite(value)) {
      tokens.push(String(value));
    }
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      appendClassValue(item, tokens);
    }
    return;
  }

  for (const [key, enabled] of Object.entries(value)) {
    if (enabled) {
      const trimmed = key.trim();
      if (trimmed.length > 0) {
        tokens.push(trimmed);
      }
    }
  }
}

export function cn(...inputs: ClassValue[]): string {
  const tokens: string[] = [];
  for (const input of inputs) {
    appendClassValue(input, tokens);
  }
  return tokens.join(' ');
}
