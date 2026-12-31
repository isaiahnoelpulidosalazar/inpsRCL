import { useRef, useState } from 'react';
import { Badge, Button, ButtonGroup, Card, Code, Heading, Stack, Text } from 'inpsrcl';
import {
  Chapter,
  ChapterNav,
  Cue,
  FocalMedia,
  ScrollProgress,
  Sequence,
  StickyStage,
  useCinemaTimeline,
} from 'inpsrcl/cinema';
import 'inpsrcl/cinema.css';
import type { Meta, StoryObj } from './storyTypes';

function CinemaOverviewDemo() {
  const [debug, setDebug] = useState(false);

  return (
    <Stack gap="6">
      <Chapter id="cinema-hero" hero debug={debug} aria-label="Cinema hero chapter">
        <Card variant="outlined" padding="lg">
          <Stack gap="4">
            <Stack direction="horizontal" justify="between" align="center" gap="md">
              <Heading level={2} size="2xl">
                Opt-in Scroll Choreography
              </Heading>
              <Button
                size="sm"
                variant={debug ? 'primary' : 'outline'}
                onClick={() => setDebug((prev) => !prev)}
              >
                {debug ? 'Debug On' : 'Debug Overlay'}
              </Button>
            </Stack>
            <Sequence gap="0.75rem" staggerMs={80}>
              <Cue hero preset="fade">
                <Text muted>
                  Import <Code>inpsrcl/cinema</Code> and <Code>inpsrcl/cinema.css</Code> only on
                  storytelling pages. Hero chapters start active and visible for LCP safety, and{' '}
                  <Code>Sequence</Code> auto-indexes direct <Code>Cue</Code> children.
                </Text>
              </Cue>
              <Cue hero preset="fade">
                <ChapterNav
                  label="Story sections"
                  items={[
                    { id: 'cinema-hero', label: 'Hero' },
                    { id: 'cinema-stage', label: 'Pinned Stage' },
                  ]}
                />
              </Cue>
              <Cue hero preset="fade">
                <Code block variant="subtle">
                  {`import 'inpsrcl/cinema.css';\nimport { Chapter, ChapterNav, StickyStage, Sequence, Cue, FocalMedia, ScrollProgress, useCinemaTimeline } from 'inpsrcl/cinema';`}
                </Code>
              </Cue>
            </Sequence>
          </Stack>
        </Card>
      </Chapter>

      <StickyStage
        id="cinema-stage"
        height="160vh"
        debug={debug}
        aria-label="Pinned showcase stage"
      >
        <Stack gap="4">
          <ScrollProgress label="Pinned stage progress" thickness="6px" />
          <Sequence layout="grid" columns={2} gap="1.5rem" staggerMs={90}>
            <Cue preset="reveal" exitPreset="fade" enterAt={0} exitAt={0.7}>
              <Card variant="filled" padding="md">
                <Heading level={3} size="lg">
                  Stage-synced enterAt / exitAt
                </Heading>
                <Text size="sm" muted>
                  Nested cues and <Code>FocalMedia</Code> subscribe to the enclosing{' '}
                  <Code>StickyStage</Code> directly and emit <Code>data-phase</Code> (
                  <Code>before</Code>, <Code>enter</Code>, <Code>active</Code>, <Code>exit</Code>,{' '}
                  <Code>after</Code>).
                </Text>
              </Card>
            </Cue>
            <Cue preset="scale" exitPreset="rise" enterAt={0.2} exitAt={1}>
              <FocalMedia
                aspectRatio="16 / 9"
                focalPoint="50% 45%"
                parallax={20}
                caption="Overscanned parallax synced to StickyStage — hosted at inpsstudio.com/apps/inpsrcl"
              >
                <img
                  src="https://inpsstudio.com/apps/inpsrcl/og-cover.jpg"
                  alt="inpsRCL component library cover"
                  referrerPolicy="no-referrer"
                />
              </FocalMedia>
            </Cue>
          </Sequence>
        </Stack>
      </StickyStage>
    </Stack>
  );
}

function ReducedMotionModesDemo() {
  return (
    <Sequence layout="grid" columns={2} gap="1rem">
      <Chapter id="rm-crossfade" reducedMotion="crossfade" aria-label="Crossfade mode">
        <Cue preset="rise">
          <Card variant="outlined" padding="md">
            <Heading level={3} size="base">
              Crossfade Mode
            </Heading>
            <Text size="sm" muted>
              Disables spatial transforms and clip-paths, retaining a subtle opacity transition.
            </Text>
          </Card>
        </Cue>
      </Chapter>
      <Chapter id="rm-instant" reducedMotion="instant" aria-label="Instant mode">
        <Cue preset="scale">
          <Card variant="outlined" padding="md">
            <Heading level={3} size="base">
              Instant Mode
            </Heading>
            <Text size="sm" muted>
              Snaps elements immediately to their final visible state with zero motion and cancels
              active WAAPI animations on live OS preference changes.
            </Text>
          </Card>
        </Cue>
      </Chapter>
    </Sequence>
  );
}

function WaapiTimelineDemo() {
  const [progress, setProgress] = useState(0.4);
  const [duration, setDuration] = useState(600);
  const [debug, setDebug] = useState(true);
  const readoutRef = useRef<HTMLSpanElement | null>(null);

  const { ref: targetRef, setProgress: setTimelineProgress } = useCinemaTimeline<HTMLDivElement>({
    mode: 'static',
    debug,
    onProgress: (value) => {
      if (readoutRef.current) {
        readoutRef.current.textContent = value.toFixed(2);
      }
    },
    waapi: {
      keyframes: [
        { opacity: 0.4, transform: 'translate3d(0px, 12px, 0px) scale(0.96)' },
        { opacity: 1, transform: 'translate3d(0px, 0px, 0px) scale(1)' },
      ],
      duration,
      scrub: true,
    },
  });

  const update = (next: number) => {
    setProgress(next);
    setTimelineProgress(next);
  };

  return (
    <Card variant="outlined" padding="md" style={{ maxWidth: '38rem' }}>
      <Card.Header>
        <Stack direction="horizontal" justify="between" align="center" gap="md">
          <Heading level={3} size="lg">
            useCinemaTimeline Reactive WAAPI
          </Heading>
          <Badge tone="accent" variant="subtle">
            <span ref={readoutRef}>{progress.toFixed(2)}</span>
          </Badge>
        </Stack>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          <div
            ref={targetRef}
            style={{
              position: 'relative',
              padding: '1.5rem 1.25rem 1.25rem',
              borderRadius: 'var(--inpsrcl-radius-md)',
              border: '1px solid var(--inpsrcl-color-border)',
              backgroundColor: 'var(--inpsrcl-color-bg-subtle)',
            }}
          >
            {debug ? (
              <span className="inpsrcl-cinema-debug" aria-hidden="true" data-cinema-debug="waapi">
                waapi · {duration}ms
                <span data-cinema-debug-live="" />
              </span>
            ) : null}
            <Text size="sm" weight="medium">
              Scrubbed target updated directly via DOM attributes, live debug readout, and reactive
              WAAPI duration updates.
            </Text>
          </div>
          <input
            aria-label="Timeline progress"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={progress}
            onChange={(event) => update(Number(event.target.value))}
          />
          <Stack direction="horizontal" justify="between" align="center" gap="sm">
            <ButtonGroup attached size="xs" variant="outline" aria-label="WAAPI duration">
              {[300, 600, 1000].map((ms) => (
                <Button
                  key={ms}
                  variant={duration === ms ? 'primary' : 'outline'}
                  onClick={() => setDuration(ms)}
                >
                  {ms}ms
                </Button>
              ))}
            </ButtonGroup>
            <Stack direction="horizontal" gap="sm">
              <Button variant="outline" size="sm" onClick={() => setDebug((prev) => !prev)}>
                {debug ? 'Hide Debug' : 'Show Debug'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => update(0)}>
                Reset
              </Button>
              <Button variant="primary" size="sm" onClick={() => update(1)}>
                Complete
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Card.Body>
    </Card>
  );
}

function FocalMediaParallaxDemo() {
  return (
    <Sequence layout="grid" columns={2} gap="1.5rem">
      <FocalMedia
        aspectRatio="16 / 9"
        focalPoint="25% 50%"
        parallax={24}
        zoom={[1, 1.08]}
        caption="Focal point 25% 50% (left-anchored, overscanned)"
      >
        <img
          src="https://inpsstudio.com/apps/inpsrcl/og-cover.jpg"
          alt="inpsRCL cover left focal crop"
          referrerPolicy="no-referrer"
        />
      </FocalMedia>
      <FocalMedia
        aspectRatio="4 / 3"
        focalPoint="75% 50%"
        parallax={16}
        zoom={[1, 1.05]}
        caption="Focal point 75% 50% (4:3 reserved aspect ratio)"
      >
        <img
          src="https://inpsstudio.com/apps/inpsrcl/og-cover.jpg"
          alt="inpsRCL cover right focal crop"
          referrerPolicy="no-referrer"
        />
      </FocalMedia>
    </Sequence>
  );
}

function CustomContainerAndHorizontalDemo() {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  return (
    <Stack gap="4">
      <Text size="sm" muted>
        Scroll horizontally inside the bounded container below. <Code>ScrollProgress</Code> and{' '}
        <Code>Chapter</Code> scope their observer pool and rAF channel to{' '}
        <Code>scrollContainer</Code>.
      </Text>
      <ScrollProgress
        axis="x"
        scrollContainer={scrollRef}
        label="Horizontal gallery progress"
        thickness="5px"
      />
      <div
        ref={scrollRef}
        style={{
          display: 'flex',
          gap: '1rem',
          overflowX: 'auto',
          padding: '1rem',
          borderRadius: 'var(--inpsrcl-radius-md)',
          border: '1px solid var(--inpsrcl-color-border)',
          backgroundColor: 'var(--inpsrcl-color-surface)',
        }}
      >
        {['Frame 01', 'Frame 02', 'Frame 03', 'Frame 04'].map((label, idx) => (
          <Chapter
            key={label}
            id={`h-frame-${idx + 1}`}
            axis="x"
            scrollContainer={scrollRef}
            style={{ minWidth: '22rem', flexShrink: 0 }}
            aria-label={label}
          >
            <Card variant="filled" padding="lg">
              <Stack gap="2">
                <Badge tone="accent" variant="subtle">
                  axis=&quot;x&quot;
                </Badge>
                <Heading level={3} size="lg">
                  {label}
                </Heading>
                <Text size="sm" muted>
                  Tracked relative to the enclosing scrollable container instead of the window
                  viewport.
                </Text>
              </Stack>
            </Card>
          </Chapter>
        ))}
      </div>
    </Stack>
  );
}

const meta: Meta<typeof CinemaOverviewDemo> = {
  title: 'Cinema/Scroll Choreography',
  component: CinemaOverviewDemo,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof CinemaOverviewDemo>;

export const Overview: Story = {};
export const ReducedMotionModes: Story = {
  render: () => <ReducedMotionModesDemo />,
};
export const WaapiTimeline: Story = {
  render: () => <WaapiTimelineDemo />,
};
export const FocalMediaParallax: Story = {
  render: () => <FocalMediaParallaxDemo />,
};
export const CustomContainerAndHorizontal: Story = {
  render: () => <CustomContainerAndHorizontalDemo />,
};
