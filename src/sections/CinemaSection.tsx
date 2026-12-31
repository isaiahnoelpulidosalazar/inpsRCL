import { useRef, useState } from 'react';
import {
  Badge,
  Button,
  ButtonGroup,
  Card,
  Code,
  Heading,
  Stack,
  Text,
} from 'inpsrcl';
import {
  Chapter,
  ChapterNav,
  Cue,
  FocalMedia,
  ScrollProgress,
  Sequence,
  StickyStage,
  useCinemaTimeline,
  type CinemaReducedMotionMode,
} from 'inpsrcl/cinema';

const MOTION_MODES: Array<{ value: CinemaReducedMotionMode; label: string; hint: string }> = [
  { value: 'auto', label: 'Auto', hint: 'Follows system preference' },
  { value: 'crossfade', label: 'Crossfade', hint: 'Opacity only, no spatial shift' },
  { value: 'instant', label: 'Instant', hint: 'Zero transitions or transforms' },
];

const WAAPI_DURATIONS = [300, 600, 1000] as const;

const CUE_SHOWCASE_ITEMS = [
  {
    title: 'LCP-Safe First Paint',
    preset: 'rise' as const,
    exitPreset: 'fade' as const,
    enterAt: 0,
    exitAt: 0.48,
    body: 'Hero chapters and default cues render visible immediately — never hidden behind JS-gated opacity: 0 traps.',
  },
  {
    title: 'Stage-Synced Beats',
    preset: 'reveal' as const,
    exitPreset: 'rise' as const,
    enterAt: 0.25,
    exitAt: 0.78,
    body: 'StickyStage broadcasts pinned progress to nested Cue and FocalMedia via context — zero per-frame React renders.',
  },
  {
    title: 'Shared Observer Pool',
    preset: 'scale' as const,
    exitPreset: 'fade' as const,
    enterAt: 0.52,
    exitAt: 1,
    body: 'Root-scoped IntersectionObserver pooling, custom scrollContainer, and horizontal axis="x" math built in.',
  },
];

function WaapiScrubDemo({ reducedMotion }: { reducedMotion: CinemaReducedMotionMode }) {
  const [sliderValue, setSliderValue] = useState(0.35);
  const [duration, setDuration] = useState<number>(600);
  const progressReadoutRef = useRef<HTMLSpanElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const { ref: targetRef, setProgress: setTimelineProgress } = useCinemaTimeline<HTMLDivElement>({
    mode: 'static',
    reducedMotion,
    onProgress: (value) => {
      if (progressReadoutRef.current) {
        progressReadoutRef.current.textContent = value.toFixed(2);
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${value})`;
      }
    },
    waapi: {
      keyframes: [
        { opacity: 0.45, transform: 'translate3d(0px, 10px, 0px) scale(0.97)' },
        { opacity: 1, transform: 'translate3d(0px, 0px, 0px) scale(1)' },
      ],
      duration,
      scrub: true,
    },
  });

  const handleScrub = (nextValue: number) => {
    setSliderValue(nextValue);
    setTimelineProgress(nextValue);
  };

  return (
    <Card variant="outlined" padding="md">
      <Card.Header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading level={3} size="lg">
            useCinemaTimeline + Reactive WAAPI
          </Heading>
          <span
            ref={progressReadoutRef}
            className="font-mono text-xs tabular-nums"
            style={{ color: 'var(--inpsrcl-color-muted)' }}
          >
            {sliderValue.toFixed(2)}
          </span>
        </div>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <div
            ref={targetRef}
            className="rounded-lg border p-5"
            style={{
              backgroundColor: 'var(--inpsrcl-color-bg-subtle)',
              borderColor: 'var(--inpsrcl-color-border)',
            }}
          >
            <Stack gap="3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Text size="sm" weight="semibold">
                  Scrubbed Cinema Target
                </Text>
                <div className="flex items-center gap-2">
                  <Badge tone="neutral" variant="outline">
                    {duration}ms
                  </Badge>
                  <Badge tone="accent" variant="subtle">
                    {reducedMotion}
                  </Badge>
                </div>
              </div>
              <Text size="xs" muted>
                Drag the slider or switch duration to recreate the WAAPI animation reactively while
                keeping progress synced with zero child re-renders.
              </Text>
              <div
                className="h-2 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--inpsrcl-color-border)' }}
              >
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left"
                  style={{
                    backgroundColor: 'var(--inpsrcl-color-accent)',
                    transform: `scaleX(${sliderValue})`,
                  }}
                />
              </div>
            </Stack>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium">Duration</span>
              <ButtonGroup attached size="xs" variant="outline" aria-label="WAAPI duration">
                {WAAPI_DURATIONS.map((ms) => (
                  <Button
                    key={ms}
                    variant={duration === ms ? 'primary' : 'outline'}
                    onClick={() => setDuration(ms)}
                  >
                    {ms}ms
                  </Button>
                ))}
              </ButtonGroup>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => handleScrub(0)}>
                Reset
              </Button>
              <Button variant="primary" size="sm" onClick={() => handleScrub(1)}>
                Complete
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="cinema-scrub-slider" className="text-xs font-medium">
              Progress
            </label>
            <input
              id="cinema-scrub-slider"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={sliderValue}
              onChange={(event) => handleScrub(Number(event.target.value))}
              className="flex-1 accent-[var(--inpsrcl-color-accent)]"
            />
          </div>
        </Stack>
      </Card.Body>
    </Card>
  );
}

export function CinemaSection() {
  const [reducedMotion, setReducedMotion] = useState<CinemaReducedMotionMode>('auto');
  const [debugEnabled, setDebugEnabled] = useState(false);
  const stagePctRef = useRef<HTMLSpanElement | null>(null);

  const activeModeInfo =
    MOTION_MODES.find((item) => item.value === reducedMotion) ?? MOTION_MODES[0];

  return (
    <Chapter
      id="cinema"
      reducedMotion={reducedMotion}
      debug={debugEnabled}
      aria-labelledby="cinema-heading"
      className="space-y-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Heading level={2} size="2xl" id="cinema-heading">
              Cinema &amp; Scroll Choreography
            </Heading>
            <Badge tone="accent" variant="subtle">
              Opt-in subpath
            </Badge>
          </div>
          <Text size="sm" muted>
            Isolated under <Code>inpsrcl/cinema</Code> and <Code>inpsrcl/cinema.css</Code> with
            stage-synced beats, <Code>ScrollProgress</Code>, <Code>ChapterNav</Code>, live reduced
            motion, and zero overhead on core <Code>inpsrcl</Code> imports.
          </Text>
          <ChapterNav
            label="Cinema section navigation"
            reducedMotion={reducedMotion}
            items={[
              { id: 'cinema-showcase-stage', label: 'Pinned Stage' },
              { id: 'cinema-waapi-row', label: 'WAAPI Scrub & Imports' },
            ]}
          />
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={debugEnabled ? 'primary' : 'outline'}
              onClick={() => setDebugEnabled((prev) => !prev)}
            >
              {debugEnabled ? 'Debug On' : 'Debug Overlay'}
            </Button>
            <ButtonGroup
              attached
              size="sm"
              variant="outline"
              aria-label="Cinema reduced motion mode"
            >
              {MOTION_MODES.map((item) => (
                <Button
                  key={item.value}
                  variant={reducedMotion === item.value ? 'primary' : 'outline'}
                  onClick={() => setReducedMotion(item.value)}
                >
                  {item.label}
                </Button>
              ))}
            </ButtonGroup>
          </div>
          <span
            className="font-mono text-[11px]"
            style={{ color: 'var(--inpsrcl-color-muted)' }}
          >
            {activeModeInfo.hint}
          </span>
        </div>
      </div>

      <StickyStage
        id="cinema-showcase-stage"
        height="175vh"
        pinTop="5rem"
        reducedMotion={reducedMotion}
        debug={debugEnabled}
        aria-label="Pinned cinema showcase stage"
        className="rounded-xl border"
        style={{
          borderColor: 'var(--inpsrcl-color-border)',
          backgroundColor: 'var(--inpsrcl-color-surface)',
        }}
        pinClassName="p-6 sm:p-8"
        onProgress={(progress) => {
          if (stagePctRef.current) {
            stagePctRef.current.textContent = `${Math.round(progress * 100)}%`;
          }
        }}
      >
        <Stack gap="6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Heading level={3} size="lg">
                StickyStage + Sequence + FocalMedia
              </Heading>
              <Text size="sm" muted>
                Scroll through this pinned stage to drive <Code>ScrollProgress</Code>, parallax
                overscan, and staged <Code>enterAt</Code>/<Code>exitAt</Code> beats directly via CSS
                custom properties.
              </Text>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-28">
                <ScrollProgress label="Pinned stage progress" thickness="6px" />
              </div>
              <span
                ref={stagePctRef}
                className="w-10 text-right font-mono text-xs tabular-nums"
                style={{ color: 'var(--inpsrcl-color-muted)' }}
              >
                0%
              </span>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <FocalMedia
                aspectRatio="16 / 9"
                focalPoint="50% 45%"
                parallax={22}
                zoom={[1, 1.06]}
                reducedMotion={reducedMotion}
                caption="FocalMedia syncs to the enclosing StickyStage and overscans vertically by |parallax| for zero edge gaps."
              >
                <img
                  src={`${import.meta.env.BASE_URL}og-cover.jpg`}
                  alt="inpsRCL component library cover"
                  referrerPolicy="no-referrer"
                />
              </FocalMedia>
            </div>

            <div className="lg:col-span-5">
              <Sequence layout="stack" gap="1rem" staggerMs={80}>
                {CUE_SHOWCASE_ITEMS.map((item) => (
                  <Cue
                    key={item.title}
                    preset={item.preset}
                    exitPreset={item.exitPreset}
                    enterAt={item.enterAt}
                    exitAt={item.exitAt}
                    reducedMotion={reducedMotion}
                  >
                    <Card variant="filled" padding="sm">
                      <Stack gap="1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Heading level={4} size="sm">
                            {item.title}
                          </Heading>
                          <div className="flex items-center gap-1.5">
                            <Code variant="outline">{item.preset}</Code>
                            <span
                              className="font-mono text-[11px]"
                              style={{ color: 'var(--inpsrcl-color-muted)' }}
                            >
                              {item.enterAt.toFixed(2)}–{item.exitAt.toFixed(2)}
                            </span>
                          </div>
                        </div>
                        <Text size="xs" muted>
                          {item.body}
                        </Text>
                      </Stack>
                    </Card>
                  </Cue>
                ))}
              </Sequence>
            </div>
          </div>
        </Stack>
      </StickyStage>

      <div id="cinema-waapi-row" className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <WaapiScrubDemo reducedMotion={reducedMotion} />
        </div>
        <div className="lg:col-span-5">
          <Card variant="outlined" padding="md">
            <Card.Header>
              <Heading level={3} size="lg">
                Opt-in Import
              </Heading>
            </Card.Header>
            <Card.Body>
              <Stack gap="3">
                <Text size="sm" muted>
                  Existing <Code>inpsrcl</Code> consumers pay zero JS, CSS, or type cost unless
                  they import from the cinema subpath:
                </Text>
                <Code block variant="subtle">
                  {`import 'inpsrcl/cinema.css';\nimport {\n  Chapter,\n  ChapterNav,\n  StickyStage,\n  Sequence,\n  Cue,\n  FocalMedia,\n  ScrollProgress,\n  useCinemaTimeline,\n} from 'inpsrcl/cinema';`}
                </Code>
                <Text size="xs" muted>
                  Built with <Code>animation-timeline: view()</Code> progressive enhancement,
                  live reduced-motion listeners, and pooled <Code>IntersectionObserver</Code> +
                  passive rAF fallbacks.
                </Text>
              </Stack>
            </Card.Body>
          </Card>
        </div>
      </div>
    </Chapter>
  );
}
