import type { CSSProperties, HTMLAttributes, ReactNode, RefCallback, RefObject } from 'react';

/**
 * Policy for honoring user reduced-motion preferences inside cinema primitives.
 *
 * - `'auto'` — follows `prefers-reduced-motion` and nearest `[data-inpsrcl-reduced-motion='reduce']`, softening motion to opacity crossfade when reduced.
 * - `'crossfade'` — disables spatial transforms and clip-paths, keeping a subtle opacity crossfade.
 * - `'instant'` — removes all transitions, transforms, and scroll-driven animations immediately.
 */
export type CinemaReducedMotionMode = 'auto' | 'crossfade' | 'instant';

/** Resolved effective motion mode applied to DOM attributes. */
export type CinemaResolvedMotionMode = 'full' | 'crossfade' | 'instant';

/** Motion engine driving progress and activation updates. */
export type CinemaEngine = 'scroll-timeline' | 'observer' | 'static';

/** Requested progress driver mode. */
export type CinemaProgressMode = 'auto' | CinemaEngine;

/** Scroll axis tracked by cinema timelines and stages. */
export type CinemaAxis = 'y' | 'x';

/** Optional custom scroll container element or ref (defaults to viewport `window`). */
export type CinemaScrollRoot = RefObject<HTMLElement | null> | HTMLElement | null;

/** Lifecycle phase of a cinema cue within its scroll window. */
export type CinemaCuePhase = 'before' | 'enter' | 'active' | 'exit' | 'after';

/** Built-in CSS choreography presets for `Cue`. */
export type CinemaCuePreset = 'fade' | 'rise' | 'scale' | 'reveal' | 'none';

/** Supported semantic landmark tags for cinema primitives. */
export type CinemaLandmarkElement =
  | 'section'
  | 'article'
  | 'div'
  | 'aside'
  | 'main'
  | 'figure'
  | 'ul'
  | 'ol';

/** Layout arrangement for `Sequence` children. */
export type CinemaSequenceLayout = 'stack' | 'grid' | 'row';

/** Optional Web Animations API (WAAPI) configuration attached to a cinema element. */
export interface CinemaWaapiOptions {
  /** Keyframes passed directly to `element.animate(keyframes, options)`. */
  keyframes: Keyframe[] | PropertyIndexedKeyframes;
  /** Duration in milliseconds when triggered or scrubbed. Defaults to `560`. */
  duration?: number;
  /** CSS easing curve. Defaults to `'cubic-bezier(0.16, 1, 0.3, 1)'`. */
  easing?: string;
  /** Delay in milliseconds before starting trigger-mode animations. */
  delay?: number;
  /** Fill mode passed to WAAPI. Defaults to `'both'`. */
  fill?: FillMode;
  /** When `true`, scrubs animation `currentTime` with normalized scroll progress `[0, 1]`. */
  scrub?: boolean;
}

/** Snapshot of a cinema timeline state emitted imperatively without React re-renders. */
export interface CinemaTimelineState {
  /** Normalized scroll progress clamped to `[0, 1]`. */
  progress: number;
  /** Whether the element is currently active in the viewport or timeline window. */
  active: boolean;
  /** Whether the element has entered at least once during the session. */
  entered: boolean;
  /** Scroll direction derived from the previous sample. */
  direction: 'up' | 'down' | 'none';
  /** Active motion engine driving this element. */
  engine: CinemaEngine;
  /** Effective reduced-motion mode applied to this element. */
  reducedMotion: CinemaResolvedMotionMode;
  /** Current lifecycle phase within the scroll window. */
  phase?: CinemaCuePhase;
}

/** Configuration for `useCinemaTimeline`. */
export interface UseCinemaTimelineOptions {
  /** Progress calculation strategy. Defaults to `'auto'`. */
  mode?: CinemaProgressMode;
  /** Scroll axis to measure progress along. Defaults to `'y'`. */
  axis?: CinemaAxis;
  /** Optional scroll container element or ref (defaults to `window`). */
  scrollContainer?: CinemaScrollRoot;
  /** Reduced-motion policy. Defaults to `'auto'`. */
  reducedMotion?: CinemaReducedMotionMode;
  /** Marks above-the-fold hero elements so they are immediately active and LCP-safe. */
  hero?: boolean;
  /** IntersectionObserver threshold(s) for activation fallback. Defaults to `0.15`. */
  threshold?: number | number[];
  /** IntersectionObserver rootMargin string. Defaults to `'0px 0px -8% 0px'`. */
  rootMargin?: string;
  /** When `true`, keeps `data-active="true"` after first entry. Defaults to `true`. */
  once?: boolean;
  /** Normalized viewport entry ratio (`0` = bottom edge, `1` = top edge). Defaults to `0.95`. */
  startOffset?: number;
  /** Normalized viewport exit ratio. Defaults to `0.15`. */
  endOffset?: number;
  /** Window start (`0..1`) when syncing inside a parent chapter/stage timeline. */
  enterAt?: number;
  /** Window end (`0..1`) when syncing inside a parent chapter/stage timeline. */
  exitAt?: number;
  /** Optional WAAPI animation scrubbed or triggered directly on the DOM node. */
  waapi?: CinemaWaapiOptions;
  /** Optional imperative callback fired when progress changes (does not trigger React renders). */
  onProgress?: (progress: number, state: CinemaTimelineState) => void;
  /** Optional imperative callback fired when `active` flips. */
  onActiveChange?: (active: boolean, state: CinemaTimelineState) => void;
}

/** Return object from `useCinemaTimeline`. */
export interface UseCinemaTimelineReturn<T extends HTMLElement = HTMLElement> {
  /** Ref callback to attach to the tracked DOM element. */
  ref: RefCallback<T>;
  /** Returns the latest timeline snapshot without subscribing React to per-frame updates. */
  getState: () => CinemaTimelineState;
  /** Programmatically sets normalized progress `[0, 1]` and syncs DOM attributes/CSS vars. */
  setProgress: (progress: number) => void;
  /** Replays any attached trigger-mode WAAPI animation from the start. */
  replay: () => void;
}

/** Listener invoked imperatively when an enclosing `StickyStage` updates its progress. */
export type CinemaStageProgressListener = (progress: number, active: boolean) => void;

/** Subscribes to an enclosing `StickyStage` progress channel without React re-renders. */
export type CinemaSubscribeStageProgress = (listener: CinemaStageProgressListener) => () => void;

/** Internal context value shared by `Chapter` / `StickyStage` with nested cinema primitives. */
export interface CinemaChapterContextValue {
  /** Optional chapter identifier for debugging and cross-referencing. */
  id?: string;
  /** Effective reduced-motion mode inherited by descendants. */
  reducedMotion: CinemaReducedMotionMode;
  /** Whether scroll-driven CSS timeline enhancement is active on this scope. */
  scrollDriven: boolean;
  /** Whether this chapter is treated as an LCP hero chapter. */
  hero: boolean;
  /** Development-only debug flag (no-op in production builds). */
  debug: boolean;
  /** Scroll axis inherited by descendants. */
  axis?: CinemaAxis;
  /** Custom scroll container inherited by descendants. */
  scrollContainer?: CinemaScrollRoot;
  /** Optional subscription channel published by `StickyStage` so descendants scrub in sync. */
  subscribeStageProgress?: CinemaSubscribeStageProgress;
  /** Returns the latest snapshot from an enclosing `StickyStage` without triggering renders. */
  getStageProgress?: () => { progress: number; active: boolean };
}

/** Props for `Chapter`. */
export interface CinemaChapterProps extends Omit<HTMLAttributes<HTMLElement>, 'onProgress'> {
  /** Semantic landmark element. Defaults to `'section'`. */
  as?: 'section' | 'article' | 'div' | 'aside' | 'main';
  /** Marks this chapter as an above-the-fold hero (LCP-safe, immediately active). */
  hero?: boolean;
  /** Scroll axis tracked by this chapter and descendants. Defaults to `'y'`. */
  axis?: CinemaAxis;
  /** Optional custom scroll container element or ref. */
  scrollContainer?: CinemaScrollRoot;
  /** Reduced-motion mode inherited by child cues and media. Defaults to `'auto'`. */
  reducedMotion?: CinemaReducedMotionMode;
  /** Progress engine selection. Defaults to `'auto'`. */
  mode?: CinemaProgressMode;
  /** Enables native CSS `animation-timeline: view()` enhancement where supported. Defaults to `true`. */
  scrollDriven?: boolean;
  /** IntersectionObserver threshold(s). Defaults to `0.15`. */
  threshold?: number | number[];
  /** IntersectionObserver rootMargin. Defaults to `'0px 0px -8% 0px'`. */
  rootMargin?: string;
  /** Keep chapter active after first entry. Defaults to `true`. */
  once?: boolean;
  /** Dev-only diagnostic overlay badge (tree-shaken in production). */
  debug?: boolean;
  /** Imperative progress listener (no per-frame React re-render). */
  onProgress?: (progress: number, state: CinemaTimelineState) => void;
  /** Imperative active-state listener. */
  onActiveChange?: (active: boolean, state: CinemaTimelineState) => void;
  children?: ReactNode;
}

/** Props for `StickyStage`. */
export interface CinemaStickyStageProps extends Omit<HTMLAttributes<HTMLElement>, 'onProgress'> {
  /** Semantic element for the outer scroll track. Defaults to `'section'`. */
  as?: 'section' | 'article' | 'div' | 'aside';
  /** Total scroll track size (height for `axis="y"`, width for `axis="x"`). Defaults to `'220vh'`. */
  height?: string;
  /** Sticky pin offset from the viewport edge (`top` for `y`, `left` for `x`). Defaults to `'0px'`. */
  pinTop?: string;
  /** Scroll axis for pinned scrubbing. Defaults to `'y'`. */
  axis?: CinemaAxis;
  /** Optional custom scroll container element or ref. */
  scrollContainer?: CinemaScrollRoot;
  /** Reduced-motion mode inherited by descendants. Defaults to `'auto'`. */
  reducedMotion?: CinemaReducedMotionMode;
  /** Dev-only diagnostic overlay badge (tree-shaken in production). */
  debug?: boolean;
  /** Optional class name applied to the inner sticky pin element. */
  pinClassName?: string;
  /** Optional inline styles applied to the inner sticky pin element. */
  pinStyle?: CSSProperties;
  /** Imperative progress listener (`0..1` across the pinned scroll span). */
  onProgress?: (progress: number, state: CinemaTimelineState) => void;
  /** Imperative active-state listener. */
  onActiveChange?: (active: boolean, state: CinemaTimelineState) => void;
  children?: ReactNode;
}

/** Props for `Sequence`. */
export interface CinemaSequenceProps extends HTMLAttributes<HTMLElement> {
  /** Container element. Defaults to `'div'`. */
  as?: 'div' | 'ul' | 'ol' | 'section';
  /** Layout arrangement. Defaults to `'stack'`. */
  layout?: CinemaSequenceLayout;
  /** Delay between indexed child cues in milliseconds. Defaults to `80`. */
  staggerMs?: number;
  /** Gap between sequence items as any valid CSS length. */
  gap?: string;
  /** Column count for `layout="grid"`. */
  columns?: number;
  /** Minimum column width for responsive `layout="grid"`. Defaults to `'240px'`. */
  minColumnWidth?: string;
  /** Automatically assigns sequential `index` props to direct `Cue` children lacking one. Defaults to `true`. */
  autoIndex?: boolean;
  children?: ReactNode;
}

/** Props for `Cue`. */
export interface CinemaCueProps extends Omit<HTMLAttributes<HTMLElement>, 'onProgress'> {
  /** Semantic wrapper element. Defaults to `'div'`. */
  as?: 'div' | 'section' | 'article' | 'aside' | 'li' | 'figure';
  /** Choreography preset. Defaults to `'rise'`. */
  preset?: CinemaCuePreset;
  /** Optional exit choreography preset applied when `data-phase="after"` (with `once={false}`). */
  exitPreset?: CinemaCuePreset;
  /** Sequence stagger index multiplied by parent `--inpsrcl-cinema-stagger`. Defaults to `0`. */
  index?: number;
  /** Scroll axis override. Inherits from enclosing `Chapter`/`StickyStage` when omitted. */
  axis?: CinemaAxis;
  /** Optional custom scroll container override. */
  scrollContainer?: CinemaScrollRoot;
  /** Explicit delay override in milliseconds. */
  delayMs?: number;
  /** Marks cue as LCP-critical hero content (never starts hidden). */
  hero?: boolean;
  /**
   * Opt-in initial hidden state before intersection on below-the-fold cues.
   * Defaults to `false` to prevent JS-gated `opacity: 0` LCP/hydration traps.
   */
  initialHidden?: boolean;
  /** Reduced-motion override. Inherits from enclosing `Chapter`/`StickyStage` when omitted. */
  reducedMotion?: CinemaReducedMotionMode;
  /** Enables native CSS `animation-timeline: view()` enhancement. Inherits when omitted. */
  scrollDriven?: boolean;
  /** IntersectionObserver threshold(s). Defaults to `0.15`. */
  threshold?: number | number[];
  /** IntersectionObserver rootMargin. Defaults to `'0px 0px -8% 0px'`. */
  rootMargin?: string;
  /** Keep cue active after entering once. Defaults to `true`. */
  once?: boolean;
  /** Window start (`0..1`) within an enclosing `StickyStage` timeline. */
  enterAt?: number;
  /** Window end (`0..1`) within an enclosing `StickyStage` timeline. */
  exitAt?: number;
  /** Optional WAAPI keyframes attached to this cue. */
  waapi?: CinemaWaapiOptions;
  /** Dev-only diagnostic overlay badge (tree-shaken in production). */
  debug?: boolean;
  /** Imperative progress listener. */
  onProgress?: (progress: number, state: CinemaTimelineState) => void;
  /** Imperative active-state listener. */
  onActiveChange?: (active: boolean, state: CinemaTimelineState) => void;
  children?: ReactNode;
}

/** Props for `FocalMedia`. */
export interface CinemaFocalMediaProps extends Omit<HTMLAttributes<HTMLElement>, 'onProgress'> {
  /** Explicit CSS aspect ratio to reserve layout space and prevent CLS. Defaults to `'16 / 9'`. */
  aspectRatio?: string;
  /** CSS `object-position` focal point (e.g. `'50% 30%'`). Defaults to `'50% 50%'`. */
  focalPoint?: string;
  /** Vertical scroll-parallax travel in pixels. Defaults to `24`. Set `0` to disable parallax. */
  parallax?: number;
  /** Subtle scale zoom range `[from, to]`. Defaults to `[1, 1.06]`. */
  zoom?: readonly [number, number];
  /** Marks media as hero/LCP-safe (disables initial hidden state and parallax jumps). */
  hero?: boolean;
  /** Reduced-motion override. Inherits from enclosing `Chapter`/`StickyStage` when omitted. */
  reducedMotion?: CinemaReducedMotionMode;
  /** Enables native CSS `animation-timeline: view()` scrub where supported. Inherits when omitted. */
  scrollDriven?: boolean;
  /** Window start (`0..1`) within an enclosing `StickyStage` timeline. */
  enterAt?: number;
  /** Window end (`0..1`) within an enclosing `StickyStage` timeline. */
  exitAt?: number;
  /** Optional accessible caption rendered in `<figcaption>`. */
  caption?: ReactNode;
  /** Dev-only diagnostic overlay badge (tree-shaken in production). */
  debug?: boolean;
  /** Imperative progress listener. */
  onProgress?: (progress: number, state: CinemaTimelineState) => void;
  children: ReactNode;
}

/** Props for `ScrollProgress`. */
export interface CinemaScrollProgressProps extends HTMLAttributes<HTMLDivElement> {
  /** Visual orientation of the progress bar. Defaults to `'horizontal'`. */
  orientation?: 'horizontal' | 'vertical';
  /** Scroll axis measured when not inside a `StickyStage`. Defaults to `'y'`. */
  axis?: CinemaAxis;
  /** Optional custom scroll container element or ref. */
  scrollContainer?: CinemaScrollRoot;
  /** Pin placement helper (`'none' | 'sticky' | 'fixed'`). Defaults to `'none'`. */
  placement?: 'none' | 'sticky' | 'fixed';
  /** Bar thickness (height when horizontal, width when vertical). Defaults to `'3px'`. */
  thickness?: string;
  /** Accessible label for the progressbar landmark. Defaults to `'Scroll progress'`. */
  label?: string;
}

/** Item configuration for `ChapterNav`. */
export interface CinemaChapterNavItem {
  /** Target chapter element `id` observed for scrollspy activation. */
  id: string;
  /** Visible link label. */
  label: ReactNode;
  /** Optional explicit href (defaults to `#${id}`). */
  href?: string;
}

/** Props for `ChapterNav`. */
export interface CinemaChapterNavProps extends HTMLAttributes<HTMLElement> {
  /** Ordered list of chapters to observe and link to. */
  items: ReadonlyArray<CinemaChapterNavItem>;
  /** Layout orientation. Defaults to `'horizontal'`. */
  orientation?: 'horizontal' | 'vertical';
  /** Optional custom scroll container element or ref. */
  scrollContainer?: CinemaScrollRoot;
  /** Reduced-motion policy applied to anchor scrolling. Defaults to `'auto'`. */
  reducedMotion?: CinemaReducedMotionMode;
  /** IntersectionObserver rootMargin used for active-chapter detection. Defaults to `'-20% 0px -55% 0px'`. */
  rootMargin?: string;
  /** Accessible label for the `<nav>` landmark. Defaults to `'Chapter navigation'`. */
  label?: string;
  /** Optional callback fired when the active chapter id changes. */
  onActiveChapterChange?: (id: string) => void;
}
