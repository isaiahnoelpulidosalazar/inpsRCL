import { useRef, useState } from 'react';
import { Badge, Button, Card, Code, Heading, Stack, Text } from 'inpsrcl';
import {
  Chapter,
  Cue,
  FocalMedia,
  Sequence,
  StickyStage,
  useCinemaTimeline,
} from 'inpsrcl/cinema';
import 'inpsrcl/cinema.css';
import type { Meta, StoryObj } from './storyTypes';

function CinemaOverviewDemo() {
  return (
    <Stack gap="6">
      <Chapter id="cinema-hero" hero aria-label="Cinema hero chapter">
        <Card variant="outlined" padding="lg">
          <Sequence gap="0.75rem" staggerMs={80}>
            <Cue hero preset="rise" index={0}>
              <Heading level={2} size="2xl">
                Opt-in Scroll Choreography
              </Heading>
            </Cue>
            <Cue hero preset="fade" index={1}>
              <Text muted>
                Import <Code>inpsrcl/cinema</Code> and <Code>inpsrcl/cinema.css</Code> only on
                storytelling pages. Hero chapters start active and visible for LCP safety.
              </Text>
            </Cue>
            <Cue hero preset="fade" index={2}>
              <Code block variant="subtle">
                {`import 'inpsrcl/cinema.css';\nimport { Chapter, StickyStage, Sequence, Cue, FocalMedia, useCinemaTimeline } from 'inpsrcl/cinema';`}
              </Code>
            </Cue>
          </Sequence>
        </Card>
      </Chapter>

      <StickyStage id="cinema-stage" height="160vh" aria-label="Pinned showcase stage">
        <Sequence layout="grid" columns={2} gap="1.5rem" staggerMs={90}>
          <Cue preset="rise" index={0}>
            <Card variant="filled" padding="md">
              <Heading level={3} size="lg">
                Zero per-frame re-renders
              </Heading>
              <Text size="sm" muted>
                Progress writes directly to <Code>--inpsrcl-cinema-progress</Code> and{' '}
                <Code>data-progress</Code> via a shared passive scroll loop and pooled{' '}
                <Code>IntersectionObserver</Code>.
              </Text>
            </Card>
          </Cue>
          <Cue preset="scale" index={1}>
            <FocalMedia
              aspectRatio="16 / 9"
              focalPoint="50% 45%"
              parallax={20}
              caption="Hosted at inpsstudio.com/apps/inpsrcl"
            >
              <img
                src="https://inpsstudio.com/apps/inpsrcl/og-cover.jpg"
                alt="inpsRCL component library cover"
                referrerPolicy="no-referrer"
              />
            </FocalMedia>
          </Cue>
        </Sequence>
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
              Snaps elements immediately to their final visible state with zero motion.
            </Text>
          </Card>
        </Cue>
      </Chapter>
    </Sequence>
  );
}

function WaapiTimelineDemo() {
  const [progress, setProgress] = useState(0.4);
  const readoutRef = useRef<HTMLSpanElement | null>(null);

  const { ref: targetRef, setProgress: setTimelineProgress } = useCinemaTimeline<HTMLDivElement>({
    mode: 'static',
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
      duration: 600,
      scrub: true,
    },
  });

  const update = (next: number) => {
    setProgress(next);
    setTimelineProgress(next);
  };

  return (
    <Card variant="outlined" padding="md" style={{ maxWidth: '36rem' }}>
      <Card.Header>
        <Stack direction="horizontal" justify="between" align="center" gap="md">
          <Heading level={3} size="lg">
            useCinemaTimeline WAAPI Scrub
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
              padding: '1.25rem',
              borderRadius: 'var(--inpsrcl-radius-md)',
              border: '1px solid var(--inpsrcl-color-border)',
              backgroundColor: 'var(--inpsrcl-color-bg-subtle)',
            }}
          >
            <Text size="sm" weight="medium">
              Scrubbed target updated directly via DOM attributes and WAAPI currentTime.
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
          <Stack direction="horizontal" gap="sm">
            <Button variant="outline" size="sm" onClick={() => update(0)}>
              Reset
            </Button>
            <Button variant="primary" size="sm" onClick={() => update(1)}>
              Complete
            </Button>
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
        caption="Focal point 25% 50% (left-anchored)"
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
