export function mergeDescribedBy(...sources: ReadonlyArray<unknown>): string | undefined {
  const tokens: string[] = [];
  for (const source of sources) {
    if (typeof source !== 'string') continue;
    for (const part of source.trim().split(/\s+/)) {
      if (part && !tokens.includes(part)) {
        tokens.push(part);
      }
    }
  }
  return tokens.length > 0 ? tokens.join(' ') : undefined;
}
