import fs from 'node:fs';
import path from 'node:path';
import { render, screen, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import {
  Chapter,
  ChapterNav,
  Cue,
  FocalMedia,
  ScrollProgress,
  Sequence,
  StickyStage,
  clampProgress,
  computeElementProgress,
  computeStickyStageProgress,
  formatProgress,
  isCinemaDebugEnabled,
  observeCinemaIntersection,
  resolveCinemaPhase,
  resolveEffectiveMotionMode,
  useCinemaTimeline,
} from '../src/cinema';

type MockIntersectionEntry = Partial<IntersectionObserverEntry> & {
  target: Element;
  isIntersecting: boolean;
};

let observerInstances: MockIntersectionObserver[] = [];

class MockIntersectionObserver {
  callback: IntersectionObserverCallback;
  observed = new Set<Element>();
  disconnected = false;
  options?: IntersectionObserverInit;

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    observerInstances.push(this);
  }

  observe(element: Element) {
    this.observed.add(element);
  }

  unobserve(element: Element) {
    this.observed.delete(element);
  }

  disconnect() {
    this.disconnected = true;
    this.observed.clear();
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  trigger(entries: MockIntersectionEntry[]) {
    this.callback(entries as IntersectionObserverEntry[], this as unknown as IntersectionObserver);
  }
}

const originalIntersectionObserver = globalThis.IntersectionObserver;
const originalMatchMedia = window.matchMedia;

let reducedMotionMatches = false;
let reducedMotionListeners: Array<(event: MediaQueryListEvent) => void> = [];

function setReducedMotionMatch(matches: boolean) {
  reducedMotionMatches = matches;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      return query === '(prefers-reduced-motion: reduce)' ? reducedMotionMatches : false;
    },
    media: query,
    onchange: null,
    addListener: (cb: (event: MediaQueryListEvent) => void) => {
      if (query === '(prefers-reduced-motion: reduce)') {
        reducedMotionListeners.push(cb);
      }
    },
    removeListener: (cb: (event: MediaQueryListEvent) => void) => {
      reducedMotionListeners = reducedMotionListeners.filter((item) => item !== cb);
    },
    addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
      if (query === '(prefers-reduced-motion: reduce)') {
        reducedMotionListeners.push(cb);
      }
    },
    removeEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
      reducedMotionListeners = reducedMotionListeners.filter((item) => item !== cb);
    },
    dispatchEvent: vi.fn(),
  }));
}

function emitReducedMotionChange(matches: boolean) {
  reducedMotionMatches = matches;
  for (const listener of [...reducedMotionListeners]) {
    listener({ matches, media: '(prefers-reduced-motion: reduce)' } as MediaQueryListEvent);
  }
}

describe('inpsrcl/cinema — zero-runtime scroll choreography', () => {
  beforeEach(() => {
    observerInstances = [];
    reducedMotionListeners = [];
    globalThis.IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver;
    setReducedMotionMatch(false);
  });

  afterEach(() => {
    globalThis.IntersectionObserver = originalIntersectionObserver;
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('computes pure clamped progress values and sticky stage math deterministically', () => {
    expect(clampProgress(-0.4)).toBe(0);
    expect(clampProgress(Number.NaN)).toBe(0);
    expect(clampProgress(0.42)).toBe(0.42);
    expect(clampProgress(1.8)).toBe(1);
    expect(formatProgress(0.33333)).toBe('0.333');

    expect(computeElementProgress({ top: 1000, height: 200 }, 1000, 0.95, 0.15)).toBe(0);
    expect(computeElementProgress({ top: -100, height: 200 }, 1000, 0.95, 0.15)).toBe(1);

    expect(computeStickyStageProgress({ top: 0, height: 2200 }, 1000)).toBe(0);
    expect(computeStickyStageProgress({ top: -600, height: 2200 }, 1000)).toBe(0.5);
    expect(computeStickyStageProgress({ top: -1200, height: 2200 }, 1000)).toBe(1);
  });

  it('keeps hero and default cues LCP-safe (never gated behind opacity: 0)', () => {
    render(
      <>
        <Chapter id="hero" hero aria-label="Hero showcase">
          <Cue hero initialHidden preset="rise">
            <h1>inpsRCL Cinema</h1>
          </Cue>
          <Cue preset="fade">
            <p>Default visible cue</p>
          </Cue>
        </Chapter>
        <Chapter id="below-fold" aria-label="Below the fold">
          <Cue initialHidden preset="scale" data-testid="opt-in-hidden">
            <p>Below-the-fold cue</p>
          </Cue>
        </Chapter>
      </>
    );

    const chapter = screen.getByRole('region', { name: 'Hero showcase' });
    expect(chapter).toHaveAttribute('data-hero', 'true');
    expect(chapter).toHaveAttribute('data-active', 'true');
    expect(chapter).toHaveAttribute('data-progress', '1.000');

    const headingCue = screen
      .getByRole('heading', { name: 'inpsRCL Cinema' })
      .closest('.inpsrcl-cinema-cue');
    expect(headingCue).toHaveAttribute('data-hero', 'true');
    expect(headingCue).toHaveAttribute('data-initial-hidden', 'false');
    expect(headingCue).toHaveAttribute('data-active', 'true');

    const defaultCue = screen.getByText('Default visible cue').closest('.inpsrcl-cinema-cue');
    expect(defaultCue).toHaveAttribute('data-initial-hidden', 'false');
    expect(defaultCue).toHaveAttribute('data-active', 'true');

    const optInCue = screen.getByTestId('opt-in-hidden');
    expect(optInCue).toHaveAttribute('data-initial-hidden', 'true');
  });

  it('renders cleanly during SSR with semantic landmarks, figure/figcaption, and CLS-safe styles', () => {
    const html = renderToString(
      <Chapter id="story" hero aria-label="Design tokens story">
        <StickyStage id="stage" height="240vh" aria-label="Scroll stage">
          <Sequence as="ol" layout="grid" columns={2} staggerMs={120} gap="1rem">
            <Cue as="li" index={0} preset="rise">
              Step one
            </Cue>
            <Cue as="li" index={1} preset="fade">
              Step two
            </Cue>
          </Sequence>
          <FocalMedia aspectRatio="16 / 9" focalPoint="50% 35%" caption="Showcase visual">
            <img src="/apps/inpsrcl/og-cover.jpg" alt="inpsRCL cover" />
          </FocalMedia>
        </StickyStage>
      </Chapter>
    );

    expect(html).toContain('aria-label="Design tokens story"');
    expect(html).toContain('aria-label="Scroll stage"');
    expect(html).toContain('--inpsrcl-cinema-stage-height:240vh');
    expect(html).toContain('--inpsrcl-cinema-aspect:16 / 9');
    expect(html).toContain('--inpsrcl-cinema-stagger:120ms');
    expect(html).toContain('<figcaption');
    expect(html).toContain('Showcase visual');
  });

  it('supports crossfade, instant, and ThemeProvider reducedMotion="reduce" modes', () => {
    setReducedMotionMatch(true);

    const { rerender } = render(
      <Chapter id="rm-auto" aria-label="Auto reduced motion">
        <Cue data-testid="cue-auto" preset="rise">
          Auto
        </Cue>
        <Cue data-testid="cue-instant" reducedMotion="instant" preset="rise">
          Instant
        </Cue>
        <Cue data-testid="cue-crossfade" reducedMotion="crossfade" preset="scale">
          Crossfade
        </Cue>
      </Chapter>
    );

    expect(screen.getByTestId('cue-auto')).toHaveAttribute('data-reduced-motion-mode', 'crossfade');
    expect(screen.getByTestId('cue-instant')).toHaveAttribute(
      'data-reduced-motion-mode',
      'instant'
    );
    expect(screen.getByTestId('cue-instant')).toHaveAttribute('data-active', 'true');
    expect(screen.getByTestId('cue-crossfade')).toHaveAttribute(
      'data-reduced-motion-mode',
      'crossfade'
    );

    rerender(
      <ThemeProvider reducedMotion="reduce">
        <Chapter id="rm-provider" aria-label="Provider reduced motion">
          <Cue data-testid="cue-provider" preset="rise">
            Provider reduced
          </Cue>
        </Chapter>
      </ThemeProvider>
    );

    expect(screen.getByTestId('cue-provider')).toHaveAttribute(
      'data-reduced-motion-mode',
      'instant'
    );
    expect(resolveEffectiveMotionMode('instant')).toBe('instant');
    expect(resolveEffectiveMotionMode('crossfade')).toBe('crossfade');

    const cinemaCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/cinema/cinema.css'),
      'utf8'
    );
    expect(cinemaCss).toContain("[data-reduced-motion-mode='crossfade']");
    expect(cinemaCss).toContain("[data-reduced-motion-mode='instant']");
    expect(cinemaCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(cinemaCss).toContain('@supports (animation-timeline: view())');
  });

  it('pools IntersectionObserver instances and cleans them up on unmount', () => {
    const elA = document.createElement('div');
    const elB = document.createElement('div');
    const cbA = vi.fn();
    const cbB = vi.fn();

    const unsubA = observeCinemaIntersection(elA, { threshold: 0.2, rootMargin: '0px' }, cbA);
    const unsubB = observeCinemaIntersection(elB, { threshold: 0.2, rootMargin: '0px' }, cbB);

    expect(observerInstances).toHaveLength(1);
    observerInstances[0].trigger([{ target: elA, isIntersecting: true }]);
    expect(cbA).toHaveBeenCalledTimes(1);
    expect(cbB).not.toHaveBeenCalled();

    unsubA();
    expect(observerInstances[0].disconnected).toBe(false);
    unsubB();
    expect(observerInstances[0].disconnected).toBe(true);
  });

  it('updates DOM progress and WAAPI scrub directly without per-frame React re-renders', () => {
    const renderSpy = vi.fn();
    const onProgress = vi.fn();
    const mockAnimation = {
      currentTime: 0,
      pause: vi.fn(),
      play: vi.fn(),
      cancel: vi.fn(),
    };

    const originalAnimate = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = vi.fn().mockReturnValue(mockAnimation);

    let api: ReturnType<typeof useCinemaTimeline<HTMLDivElement>> | null = null;

    function TimelineProbe() {
      renderSpy();
      const timeline = useCinemaTimeline<HTMLDivElement>({
        mode: 'observer',
        onProgress,
        waapi: {
          keyframes: [
            { opacity: 0.5, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'translateY(0px)' },
          ],
          duration: 1000,
          scrub: true,
        },
      });
      api = timeline;
      return <div ref={timeline.ref} data-testid="probe" />;
    }

    try {
      render(<TimelineProbe />);
      expect(renderSpy).toHaveBeenCalledTimes(1);
      expect(mockAnimation.pause).toHaveBeenCalledTimes(1);

      act(() => {
        api?.setProgress(0.65);
      });

      const node = screen.getByTestId('probe');
      expect(node).toHaveAttribute('data-progress', '0.650');
      expect(node.style.getPropertyValue('--inpsrcl-cinema-progress')).toBe('0.650');
      expect(mockAnimation.currentTime).toBe(650);
      expect(onProgress).toHaveBeenCalledWith(0.65, expect.objectContaining({ progress: 0.65 }));
      // Zero extra React re-renders during progress scrubbing
      expect(renderSpy).toHaveBeenCalledTimes(1);
    } finally {
      HTMLElement.prototype.animate = originalAnimate;
    }
  });

  it('preserves semantic focus order and marks dev-only debug badges aria-hidden', () => {
    render(
      <Chapter id="focus-chapter" debug aria-label="Interactive actions">
        <Sequence>
          <Cue>
            <button type="button">First action</button>
          </Cue>
          <Cue>
            <button type="button">Second action</button>
          </Cue>
        </Sequence>
      </Chapter>
    );

    const first = screen.getByRole('button', { name: 'First action' });
    const second = screen.getByRole('button', { name: 'Second action' });
    first.focus();
    expect(document.activeElement).toBe(first);
    second.focus();
    expect(document.activeElement).toBe(second);

    expect(isCinemaDebugEnabled(true)).toBe(true);
    const debugBadges = document.querySelectorAll('[data-cinema-debug]');
    expect(debugBadges.length).toBeGreaterThan(0);
    for (const badge of debugBadges) {
      expect(badge).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('broadcasts StickyStage progress to nested Cue (enterAt/exitAt) and FocalMedia without re-renders', () => {
    const childRenderSpy = vi.fn();
    let stageRectTop = 0;
    const originalInnerHeight = window.innerHeight;
    const originalRaf = window.requestAnimationFrame;

    Object.defineProperty(window, 'innerHeight', { value: 1000, configurable: true });
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    };

    function TrackedCueChild() {
      childRenderSpy();
      return <span>Beat one</span>;
    }

    const originalGetBCR = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function mockRect(this: HTMLElement) {
      if (this.getAttribute('data-inpsrcl-cinema') === 'stage') {
        return {
          top: stageRectTop,
          bottom: stageRectTop + 2000,
          height: 2000,
          width: 1000,
          left: 0,
          right: 1000,
          x: 0,
          y: stageRectTop,
          toJSON: () => ({}),
        } as DOMRect;
      }
      // Pinned child rect intentionally stays frozen at top=0
      return {
        top: 0,
        bottom: 400,
        height: 400,
        width: 800,
        left: 0,
        right: 800,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect;
    };

    try {
      render(
        <StickyStage id="broadcast-stage" height="200vh" aria-label="Broadcast stage">
          <Cue
            data-testid="beat-cue"
            enterAt={0.2}
            exitAt={0.6}
            once={false}
            initialHidden
            preset="reveal"
          >
            <TrackedCueChild />
          </Cue>
          <FocalMedia
            data-testid="stage-media"
            aspectRatio="16 / 9"
            parallax={-28}
            zoom={[1, 1.08]}
          >
            <img src="/apps/inpsrcl/og-cover.jpg" alt="Stage media" />
          </FocalMedia>
        </StickyStage>
      );

      const cue = screen.getByTestId('beat-cue');
      const media = screen.getByTestId('stage-media');
      expect(childRenderSpy).toHaveBeenCalledTimes(1);
      expect(media.style.getPropertyValue('--inpsrcl-cinema-parallax-abs')).toBe('28px');
      expect(media).toHaveAttribute('data-scroll-driven', 'false');
      expect(cue).toHaveAttribute('data-scroll-driven', 'false');

      // Initially at progress 0 -> cue outside [0.2, 0.6]
      expect(cue).toHaveAttribute('data-progress', '0.000');
      expect(cue).toHaveAttribute('data-active', 'false');
      expect(media).toHaveAttribute('data-progress', '0.000');

      // Scroll stage halfway down (top = -400 on 2000px height / 1000px vh -> progress 0.4)
      stageRectTop = -400;
      act(() => {
        window.dispatchEvent(new Event('scroll'));
      });

      // Cue window [0.2, 0.6] maps 0.4 -> 0.500 and is active
      expect(cue).toHaveAttribute('data-progress', '0.500');
      expect(cue).toHaveAttribute('data-active', 'true');
      // Media receives stage progress directly even though its own rect stayed pinned at top=0
      expect(media).toHaveAttribute('data-progress', '0.400');
      expect(media.style.getPropertyValue('--inpsrcl-cinema-progress')).toBe('0.400');

      // Scroll past window (top = -800 -> progress 0.8)
      stageRectTop = -800;
      act(() => {
        window.dispatchEvent(new Event('scroll'));
      });

      expect(cue).toHaveAttribute('data-progress', '1.000');
      expect(cue).toHaveAttribute('data-active', 'false');
      expect(media).toHaveAttribute('data-progress', '0.800');
      // Zero extra React re-renders during stage scrubbing
      expect(childRenderSpy).toHaveBeenCalledTimes(1);
    } finally {
      HTMLElement.prototype.getBoundingClientRect = originalGetBCR;
      Object.defineProperty(window, 'innerHeight', {
        value: originalInnerHeight,
        configurable: true,
      });
      window.requestAnimationFrame = originalRaf;
    }
  });

  it('ships corrected CSS safeguards (100vh->100svh, reveal scrub, overscan, focus-within, print)', () => {
    const cinemaCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/cinema/cinema.css'),
      'utf8'
    );
    const engineSrc = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/cinema/engine.ts'),
      'utf8'
    );

    const vhIndex = cinemaCss.indexOf('min-height: 100vh;');
    const svhIndex = cinemaCss.indexOf('min-height: 100svh;');
    expect(vhIndex).toBeGreaterThan(-1);
    expect(svhIndex).toBeGreaterThan(vhIndex);

    expect(cinemaCss).toContain('@keyframes inpsrcl-cinema-scroll-reveal');
    expect(cinemaCss).toContain("[data-preset='reveal']");
    expect(cinemaCss).toContain('--inpsrcl-cinema-parallax-abs');
    expect(cinemaCss).toContain("[data-initial-hidden='true']:focus-within");
    expect(cinemaCss).toContain('@media print');
    expect(cinemaCss).toContain(".inpsrcl-cinema-media[data-hero='false'][data-active='true']");

    expect(engineSrc).not.toContain('globalThis');
    expect(engineSrc).toContain('process.env.NODE_ENV');
  });

  it('supports horizontal axis="x" progress math and symmetric enter/active/exit phases', () => {
    expect(
      computeElementProgress({ top: 0, height: 100, left: 1000, width: 200 }, 1000, 0.95, 0.15, 'x')
    ).toBe(0);
    expect(
      computeElementProgress({ top: 0, height: 100, left: -100, width: 200 }, 1000, 0.95, 0.15, 'x')
    ).toBe(1);
    expect(
      computeStickyStageProgress({ top: 0, height: 500, left: -500, width: 2000 }, 1000, 'x')
    ).toBe(0.5);

    expect(resolveCinemaPhase(0.1, 0.2, 0.8)).toBe('before');
    expect(resolveCinemaPhase(0.25, 0.2, 0.8)).toBe('enter');
    expect(resolveCinemaPhase(0.5, 0.2, 0.8)).toBe('active');
    expect(resolveCinemaPhase(0.75, 0.2, 0.8)).toBe('exit');
    expect(resolveCinemaPhase(0.9, 0.2, 0.8)).toBe('after');
  });

  it('auto-indexes direct Cue children in Sequence while respecting explicit index overrides', () => {
    render(
      <Sequence staggerMs={100}>
        <Cue data-testid="c0">Zero</Cue>
        <Cue data-testid="c-custom" index={5}>
          Custom
        </Cue>
        <Cue data-testid="c2" exitPreset="fade">
          Two
        </Cue>
      </Sequence>
    );

    expect(screen.getByTestId('c0').style.getPropertyValue('--inpsrcl-cinema-cue-index')).toBe('0');
    expect(
      screen.getByTestId('c-custom').style.getPropertyValue('--inpsrcl-cinema-cue-index')
    ).toBe('5');
    expect(screen.getByTestId('c2').style.getPropertyValue('--inpsrcl-cinema-cue-index')).toBe('2');
    expect(screen.getByTestId('c2')).toHaveAttribute('data-exit-preset', 'fade');
  });

  it('scopes IntersectionObserver pooling to custom scrollContainer and reacts to live reduced-motion changes', () => {
    const container = document.createElement('div');
    const elA = document.createElement('div');
    const elB = document.createElement('div');
    const unsubA = observeCinemaIntersection(
      elA,
      { threshold: 0.1, rootMargin: '0px', root: container },
      vi.fn()
    );
    const unsubB = observeCinemaIntersection(elB, { threshold: 0.1, rootMargin: '0px' }, vi.fn());

    expect(observerInstances).toHaveLength(2);
    expect(observerInstances[0].options?.root).toBe(container);
    expect(observerInstances[1].options?.root).toBeNull();
    unsubA();
    unsubB();

    const mockAnimation = { currentTime: 0, pause: vi.fn(), play: vi.fn(), cancel: vi.fn() };
    const originalAnimate = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = vi.fn().mockReturnValue(mockAnimation);

    try {
      render(
        <Chapter id="live-rm" aria-label="Live reduced motion">
          <Cue
            data-testid="live-cue"
            waapi={{ keyframes: [{ opacity: 0.5 }, { opacity: 1 }], duration: 400, scrub: true }}
          >
            Live cue
          </Cue>
        </Chapter>
      );

      expect(screen.getByTestId('live-cue')).toHaveAttribute('data-reduced-motion-mode', 'full');

      act(() => {
        emitReducedMotionChange(true);
      });

      expect(screen.getByTestId('live-cue')).toHaveAttribute(
        'data-reduced-motion-mode',
        'crossfade'
      );
      expect(mockAnimation.cancel).toHaveBeenCalled();
    } finally {
      HTMLElement.prototype.animate = originalAnimate;
    }
  });

  it('renders ScrollProgress synced to StickyStage and ChapterNav scrollspy with reduced-motion scroll behavior', () => {
    const originalRaf = window.requestAnimationFrame;
    const originalInnerHeight = window.innerHeight;
    const originalGetBCR = HTMLElement.prototype.getBoundingClientRect;
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    const scrollIntoViewSpy = vi.fn();

    let stageTop = -600;
    Object.defineProperty(window, 'innerHeight', { value: 1000, configurable: true });
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    };
    HTMLElement.prototype.scrollIntoView = scrollIntoViewSpy;
    HTMLElement.prototype.getBoundingClientRect = function mockRect(this: HTMLElement) {
      return {
        top: stageTop,
        bottom: stageTop + 2200,
        height: 2200,
        width: 1000,
        left: 0,
        right: 1000,
        x: 0,
        y: stageTop,
        toJSON: () => ({}),
      } as DOMRect;
    };

    try {
      const onActiveChapterChange = vi.fn();
      render(
        <>
          <ChapterNav
            items={[
              { id: 'intro-ch', label: 'Intro' },
              { id: 'stage-ch', label: 'Stage' },
            ]}
            reducedMotion="instant"
            onActiveChapterChange={onActiveChapterChange}
          />
          <Chapter id="intro-ch" aria-label="Intro">
            Intro
          </Chapter>
          <StickyStage id="stage-ch" height="220vh" aria-label="Stage">
            <ScrollProgress label="Stage progress" />
          </StickyStage>
        </>
      );

      const bar = screen.getByRole('progressbar', { name: 'Stage progress' });
      expect(bar).toHaveAttribute('aria-valuenow', '50');
      expect(bar).toHaveAttribute('data-progress', '0.500');

      const stageLink = screen.getByRole('link', { name: 'Stage' });
      act(() => {
        stageLink.click();
      });

      expect(stageLink).toHaveAttribute('aria-current', 'location');
      expect(onActiveChapterChange).toHaveBeenCalledWith('stage-ch');
      expect(scrollIntoViewSpy).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));

      stageTop = -1200;
      act(() => {
        window.dispatchEvent(new Event('scroll'));
      });
      expect(bar).toHaveAttribute('aria-valuenow', '100');
    } finally {
      window.requestAnimationFrame = originalRaf;
      Object.defineProperty(window, 'innerHeight', {
        value: originalInnerHeight,
        configurable: true,
      });
      HTMLElement.prototype.getBoundingClientRect = originalGetBCR;
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  it('updates live debug badge text imperatively and recreates WAAPI animations when options change', () => {
    const firstAnim = { currentTime: 0, pause: vi.fn(), play: vi.fn(), cancel: vi.fn() };
    const secondAnim = { currentTime: 0, pause: vi.fn(), play: vi.fn(), cancel: vi.fn() };
    const animateMock = vi.fn().mockReturnValueOnce(firstAnim).mockReturnValueOnce(secondAnim);

    const originalAnimate = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = animateMock;

    let setProgressFn: ((value: number) => void) | null = null;
    const renderSpy = vi.fn();

    function ReactiveWaapiProbe({ duration }: { duration: number }) {
      renderSpy();
      const { ref, setProgress } = useCinemaTimeline<HTMLDivElement>({
        mode: 'observer',
        debug: true,
        waapi: {
          keyframes: [{ opacity: 0.4 }, { opacity: 1 }],
          duration,
          scrub: true,
        },
      });
      setProgressFn = setProgress;
      return (
        <div ref={ref} data-testid="reactive-probe">
          <span className="inpsrcl-cinema-debug" aria-hidden="true" data-cinema-debug="probe">
            probe
            <span data-cinema-debug-live="" />
          </span>
        </div>
      );
    }

    try {
      const { rerender } = render(<ReactiveWaapiProbe duration={500} />);
      expect(animateMock).toHaveBeenCalledTimes(1);
      expect(renderSpy).toHaveBeenCalledTimes(1);

      act(() => {
        setProgressFn?.(0.2);
      });
      act(() => {
        setProgressFn?.(0.5);
      });

      const liveNode = document.querySelector('[data-cinema-debug-live]');
      expect(liveNode?.textContent).toContain('0.500 ↓');
      expect(liveNode?.textContent).toContain('full');
      expect(firstAnim.currentTime).toBe(250);
      expect(renderSpy).toHaveBeenCalledTimes(1);

      rerender(<ReactiveWaapiProbe duration={1000} />);
      expect(firstAnim.cancel).toHaveBeenCalled();
      expect(animateMock).toHaveBeenCalledTimes(2);
      expect(secondAnim.currentTime).toBe(500);
    } finally {
      HTMLElement.prototype.animate = originalAnimate;
    }
  });
});
