import type { ReactNode } from 'react';

export interface CommandPaletteItem {
  /** Unique identifier for the command. */
  id: string;
  /** Primary display label for the command. */
  label: string;
  /** Optional secondary description displayed below the label. */
  description?: string;
  /** Optional group name used when passing flat `items` instead of pre-grouped `groups`. */
  group?: string;
  /** Additional searchable terms indexed by fuzzy search. */
  keywords?: ReadonlyArray<string>;
  /** Optional leading icon node rendered next to the command label. */
  icon?: ReactNode;
  /** Optional keyboard shortcut hint rendered on the right (e.g. `'⌘K'` or `['G', 'D']`). */
  shortcut?: string | ReadonlyArray<string>;
  /** Prevent highlighting or executing this command. Defaults to `false`. */
  disabled?: boolean;
  /** Optional item-level callback fired when executed via click or Enter. */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Optional consumer-defined metadata payload. */
  meta?: unknown;
}

export interface CommandPaletteGroup {
  /** Unique identifier for the command group. */
  id: string;
  /** Heading content displayed above the group's commands. */
  heading: ReactNode;
  /** Optional accessible label override for `role="group"`. */
  ariaLabel?: string;
  /** Commands rendered within this group. */
  items: ReadonlyArray<CommandPaletteItem>;
}

export interface FuzzyMatchResult {
  /** Whether the candidate text matches the query. */
  matched: boolean;
  /** Higher scores indicate stronger matches. */
  score: number;
  /** Zero-based character indices inside the target text matched by the query. */
  indices: number[];
}

export interface ScoredCommandPaletteItem {
  item: CommandPaletteItem;
  score: number;
  labelIndices: number[];
}

export interface FilteredCommandPaletteGroup {
  id: string;
  heading: ReactNode;
  ariaLabel?: string;
  items: ScoredCommandPaletteItem[];
  bestScore: number;
}

function isWordBoundary(text: string, index: number): boolean {
  if (index === 0) {
    return true;
  }
  const prev = text[index - 1];
  const curr = text[index];
  if (
    prev === ' ' ||
    prev === '-' ||
    prev === '_' ||
    prev === '/' ||
    prev === '.' ||
    prev === ':'
  ) {
    return true;
  }
  // camelCase boundary
  return Boolean(prev && curr && /[a-z]/.test(prev) && /[A-Z]/.test(curr));
}

function matchSingleToken(tokenLower: string, text: string, textLower: string): FuzzyMatchResult {
  if (!tokenLower) {
    return { matched: true, score: 0, indices: [] };
  }

  if (textLower === tokenLower) {
    return {
      matched: true,
      score: 1000,
      indices: Array.from({ length: text.length }, (_, idx) => idx),
    };
  }

  if (textLower.startsWith(tokenLower)) {
    return {
      matched: true,
      score: 750 - Math.min(text.length - tokenLower.length, 100),
      indices: Array.from({ length: tokenLower.length }, (_, idx) => idx),
    };
  }

  const substringIdx = textLower.indexOf(tokenLower);
  if (substringIdx !== -1) {
    const boundaryBonus = isWordBoundary(text, substringIdx) ? 120 : 0;
    return {
      matched: true,
      score: 520 + boundaryBonus - Math.min(substringIdx * 2, 120),
      indices: Array.from({ length: tokenLower.length }, (_, idx) => substringIdx + idx),
    };
  }

  // Ordered subsequence fuzzy match
  const indices: number[] = [];
  let queryIdx = 0;
  let score = 200;
  let lastMatchIdx = -1;

  for (let i = 0; i < textLower.length && queryIdx < tokenLower.length; i += 1) {
    if (textLower[i] === tokenLower[queryIdx]) {
      indices.push(i);
      if (lastMatchIdx === i - 1) {
        score += 32;
      } else if (lastMatchIdx !== -1) {
        score -= Math.min((i - lastMatchIdx - 1) * 4, 24);
      }
      if (isWordBoundary(text, i)) {
        score += 24;
      }
      lastMatchIdx = i;
      queryIdx += 1;
    }
  }

  if (queryIdx !== tokenLower.length) {
    return { matched: false, score: 0, indices: [] };
  }

  return {
    matched: true,
    score: Math.max(1, score - Math.min(text.length - tokenLower.length, 60)),
    indices,
  };
}

export function fuzzyScoreText(query: string, target: string): FuzzyMatchResult {
  const trimmed = query.trim();
  if (!trimmed) {
    return { matched: true, score: 0, indices: [] };
  }
  if (!target) {
    return { matched: false, score: 0, indices: [] };
  }

  const textLower = target.toLowerCase();
  const fullLower = trimmed.toLowerCase();
  const fullMatch = matchSingleToken(fullLower, target, textLower);

  const tokens = fullLower.split(/\s+/).filter(Boolean);
  if (tokens.length <= 1) {
    return fullMatch;
  }

  let combinedScore = 0;
  const combinedIndices = new Set<number>();

  for (const token of tokens) {
    const tokenResult = matchSingleToken(token, target, textLower);
    if (!tokenResult.matched) {
      return fullMatch;
    }
    combinedScore += tokenResult.score;
    for (const idx of tokenResult.indices) {
      combinedIndices.add(idx);
    }
  }

  const multiTokenScore = Math.round(combinedScore / tokens.length) + 40;
  if (fullMatch.matched && fullMatch.score >= multiTokenScore) {
    return fullMatch;
  }

  return {
    matched: true,
    score: multiTokenScore,
    indices: Array.from(combinedIndices).sort((a, b) => a - b),
  };
}

export function scoreCommandItem(
  item: CommandPaletteItem,
  query: string,
  groupHeadingText?: string
): { matched: boolean; score: number; labelIndices: number[] } {
  const trimmed = query.trim();
  if (!trimmed) {
    return { matched: true, score: 0, labelIndices: [] };
  }

  const labelResult = fuzzyScoreText(trimmed, item.label);
  let bestScore = labelResult.matched ? labelResult.score : 0;

  if (item.keywords) {
    for (const kw of item.keywords) {
      const kwResult = fuzzyScoreText(trimmed, kw);
      if (kwResult.matched) {
        bestScore = Math.max(bestScore, Math.round(kwResult.score * 0.85));
      }
    }
  }

  if (item.description) {
    const descResult = fuzzyScoreText(trimmed, item.description);
    if (descResult.matched) {
      bestScore = Math.max(bestScore, Math.round(descResult.score * 0.65));
    }
  }

  if (groupHeadingText) {
    const groupResult = fuzzyScoreText(trimmed, groupHeadingText);
    if (groupResult.matched) {
      bestScore = Math.max(bestScore, Math.round(groupResult.score * 0.6));
    }
  }

  const idResult = fuzzyScoreText(trimmed, item.id);
  if (idResult.matched) {
    bestScore = Math.max(bestScore, Math.round(idResult.score * 0.55));
  }

  // Fallback for multi-word queries spanning label + keywords + description
  if (bestScore === 0) {
    const combinedCorpus = [item.label, item.description ?? '', ...(item.keywords ?? [])]
      .join(' ')
      .trim();
    const corpusResult = fuzzyScoreText(trimmed, combinedCorpus);
    if (corpusResult.matched) {
      bestScore = Math.max(1, Math.round(corpusResult.score * 0.6));
    }
  }

  return {
    matched: bestScore > 0,
    score: bestScore,
    labelIndices: labelResult.matched ? labelResult.indices : [],
  };
}

export function normalizeCommandGroups(
  groups: ReadonlyArray<CommandPaletteGroup> = [],
  items: ReadonlyArray<CommandPaletteItem> = [],
  defaultGroupHeading: ReactNode = 'Commands'
): CommandPaletteGroup[] {
  const result: CommandPaletteGroup[] = groups.map((group) => ({ ...group }));
  if (items.length === 0) {
    return result;
  }

  const groupIndexByKey = new Map<string, number>();
  result.forEach((group, idx) => {
    groupIndexByKey.set(group.id, idx);
    if (typeof group.heading === 'string') {
      groupIndexByKey.set(group.heading, idx);
    }
  });

  const bucketed = new Map<string, { heading: ReactNode; items: CommandPaletteItem[] }>();

  for (const item of items) {
    const groupKey = item.group ?? '__default__';
    const existingIdx = item.group ? groupIndexByKey.get(item.group) : undefined;
    if (existingIdx !== undefined) {
      const targetGroup = result[existingIdx];
      result[existingIdx] = {
        ...targetGroup,
        items: [...targetGroup.items, item],
      };
      continue;
    }

    const existingBucket = bucketed.get(groupKey);
    if (existingBucket) {
      existingBucket.items.push(item);
    } else {
      bucketed.set(groupKey, {
        heading: item.group ?? defaultGroupHeading,
        items: [item],
      });
    }
  }

  for (const [key, bucket] of bucketed.entries()) {
    result.push({
      id: key === '__default__' ? 'commands' : `group-${key.toLowerCase().replace(/\s+/g, '-')}`,
      heading: bucket.heading,
      items: bucket.items,
    });
  }

  return result;
}

export function filterCommandGroups(
  groups: ReadonlyArray<CommandPaletteGroup>,
  query: string,
  options: {
    filterItem?: (item: CommandPaletteItem, query: string) => boolean;
    sortByScore?: boolean;
  } = {}
): FilteredCommandPaletteGroup[] {
  const { filterItem, sortByScore = true } = options;
  const trimmed = query.trim();
  const filteredGroups: FilteredCommandPaletteGroup[] = [];

  for (const group of groups) {
    const headingText =
      typeof group.heading === 'string' || typeof group.heading === 'number'
        ? String(group.heading)
        : group.ariaLabel;

    const scoredItems: ScoredCommandPaletteItem[] = [];

    for (const item of group.items) {
      if (filterItem) {
        if (!trimmed || filterItem(item, query)) {
          const scoreRes = scoreCommandItem(item, query, headingText);
          scoredItems.push({
            item,
            score: scoreRes.score,
            labelIndices: scoreRes.labelIndices,
          });
        }
        continue;
      }

      const scoreRes = scoreCommandItem(item, query, headingText);
      if (scoreRes.matched) {
        scoredItems.push({
          item,
          score: scoreRes.score,
          labelIndices: scoreRes.labelIndices,
        });
      }
    }

    if (scoredItems.length === 0) {
      continue;
    }

    if (trimmed.length > 0 && sortByScore && !filterItem) {
      scoredItems.sort((a, b) => b.score - a.score);
    }

    const bestScore = scoredItems.reduce((max, entry) => Math.max(max, entry.score), 0);

    filteredGroups.push({
      id: group.id,
      heading: group.heading,
      ariaLabel: group.ariaLabel,
      items: scoredItems,
      bestScore,
    });
  }

  if (trimmed.length > 0 && sortByScore && !filterItem) {
    filteredGroups.sort((a, b) => b.bestScore - a.bestScore);
  }

  return filteredGroups;
}
