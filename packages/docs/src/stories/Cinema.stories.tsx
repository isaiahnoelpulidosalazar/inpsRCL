import { Card, Code, Heading, Stack, Text } from 'inpsrcl';
import { Chapter, Cue, FocalMedia, Sequence, StickyStage } from 'inpsrcl/cinema';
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
                {`import 'inpsrcl/cinema.css';\nimport { Chapter, StickyStage, Sequence, Cue, FocalMedia } from 'inpsrcl/cinema';`}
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
