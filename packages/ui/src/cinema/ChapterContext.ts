import { createContext, useContext } from 'react';
import type { CinemaChapterContextValue } from './types';

/** Default context when cinema primitives are rendered outside a `Chapter` or `StickyStage`. */
const DEFAULT_CHAPTER_CONTEXT: CinemaChapterContextValue = {
  reducedMotion: 'auto',
  scrollDriven: true,
  hero: false,
  debug: false,
};

/** React context propagated by `Chapter` and `StickyStage` to descendant cinema primitives. */
export const CinemaChapterContext =
  createContext<CinemaChapterContextValue>(DEFAULT_CHAPTER_CONTEXT);

/** Reads the nearest enclosing cinema chapter or stage configuration. */
export function useChapterContext(): CinemaChapterContextValue {
  return useContext(CinemaChapterContext);
}
