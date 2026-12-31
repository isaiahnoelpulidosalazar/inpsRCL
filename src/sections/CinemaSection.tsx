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
  Cue,
  FocalMedia,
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

const CUE_SHOWCASE_ITEMS = [
  {
    title: 'LCP-Safe First Paint',
    preset: 'rise' as const,
    body: 'Hero chapters and default cues render visible immediately — never hidden behind JS-gated opacity: 0 traps.',
  },
  {
    title: 'Shared Observer Pool',
    preset: 'scale' as const,
    body: 'Dozens of cues share a single pooled IntersectionObserver and one passive rAF scroll loop.',
  },
  {
    title: 'Zero Per-Frame Renders',
    preset: 'fade' as const,
    body: 'Progress updates write --inpsrcl-cinema-progress and data-progress directly on the DOM node.',
  },
];

function WaapiScrubDemo({ reducedMotion }: { reducedMotion: CinemaReducedMotionMode }) {
  const [sliderValue, setSliderValue] = useState(0.35);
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
      duration: 600,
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
            useCinemaTimeline + WAAPI Scrub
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
              <div className="flex items-center justify-between gap-2">
                <Text size="sm" weight="semibold">
                  Scrubbed Cinema Target
                </Text>
                <Badge tone="accent" variant="subtle">
                  {reducedMotion}
                </Badge>
              </div>
              <Text size="xs" muted>
                Drag the slider to scrub progress directly via CSS custom properties and WAAPI
                without forcing child re-renders.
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

          <div className="flex flex-wrap items-center gap-3">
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
            <Button variant="outline" size="sm" onClick={() => handleScrub(0)}>
              Reset
            </Button>
            <Button variant="primary" size="sm" onClick={() => handleScrub(1)}>
              Complete
            </Button>
          </div>
        </Stack>
      </Card.Body>
    </Card>
  );
}

export function CinemaSection() {
  const [reducedMotion, setReducedMotion] = useState<CinemaReducedMotionMode>('auto');
  const stageBarRef = useRef<HTMLDivElement | null>(null);
  const stagePctRef = useRef<HTMLSpanElement | null>(null);

  const activeModeInfo =
    MOTION_MODES.find((item) => item.value === reducedMotion) ?? MOTION_MODES[0];

  return (
    <Chapter
      id="cinema"
      reducedMotion={reducedMotion}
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
            Isolated under <Code>inpsrcl/cinema</Code> and <Code>inpsrcl/cinema.css</Code> (~4.6 kB
            gzip JS, ~1.8 kB gzip CSS) with zero overhead on core <Code>inpsrcl</Code> imports.
          </Text>
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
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
        aria-label="Pinned cinema showcase stage"
        className="rounded-xl border"
        style={{
          borderColor: 'var(--inpsrcl-color-border)',
          backgroundColor: 'var(--inpsrcl-color-surface)',
        }}
        pinClassName="p-6 sm:p-8"
        onProgress={(progress) => {
          if (stageBarRef.current) {
            stageBarRef.current.style.transform = `scaleX(${progress})`;
          }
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
                Scroll through this pinned stage to drive progress, parallax, and zoom strictly
                through CSS custom properties.
              </Text>
            </div>
            <div className="flex items-center gap-3">
              <div
                className="h-2 w-28 overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--inpsrcl-color-border)' }}
              >
                <div
                  ref={stageBarRef}
                  className="h-full w-full origin-left"
                  style={{
                    backgroundColor: 'var(--inpsrcl-color-accent)',
                    transform: 'scaleX(0)',
                  }}
                />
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
                caption="FocalMedia reserves explicit 16:9 aspect-ratio space for zero CLS during scroll-linked parallax and zoom."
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
                {CUE_SHOWCASE_ITEMS.map((item, idx) => (
                  <Cue
                    key={item.title}
                    index={idx}
                    preset={item.preset}
                    reducedMotion={reducedMotion}
                  >
                    <Card variant="filled" padding="sm">
                      <Stack gap="1">
                        <div className="flex items-center justify-between gap-2">
                          <Heading level={4} size="sm">
                            {item.title}
                          </Heading>
                          <Code variant="outline">{item.preset}</Code>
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

      <div className="grid gap-6 lg:grid-cols-12">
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
                  {`import 'inpsrcl/cinema.css';\nimport {\n  Chapter,\n  StickyStage,\n  Sequence,\n  Cue,\n  FocalMedia,\n  useCinemaTimeline,\n} from 'inpsrcl/cinema';`}
                </Code>
                <Text size="xs" muted>
                  Built with <Code>animation-timeline: view()</Code> progressive enhancement and a
                  shared <Code>IntersectionObserver</Code> + passive rAF fallback.
                </Text>
              </Stack>
            </Card.Body>
          </Card>
        </div>
      </div>
    </Chapter>
  );
}
