import { useState } from 'react';
import {
  Avatar,
  Badge,
  Box,
  Button,
  ButtonGroup,
  Card,
  Code,
  Heading,
  IconButton,
  ProgressBar,
  Skeleton,
  Stack,
  StatusDot,
  Tag,
  Text,
  useToast,
} from 'inpsrcl';

const INITIAL_TAGS = ['Zero Runtime Deps', 'React 18 & 19', 'Strict TypeScript', 'WAI-ARIA'];

export function DisplaySection() {
  const [isLoading, setIsLoading] = useState(false);
  const [tags, setTags] = useState<string[]>(INITIAL_TAGS);
  const [progress, setProgress] = useState(68);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [selectedCard, setSelectedCard] = useState<'esm' | 'cjs'>('esm');
  const { toast } = useToast();

  const handleSimulatedAction = () => {
    setIsLoading(true);
    window.setTimeout(() => {
      setIsLoading(false);
      toast.success({
        title: 'Bundle verified',
        description: 'ESM, CJS, and TypeScript declarations passed all checks.',
      });
    }, 650);
  };

  return (
    <section id="display" aria-labelledby="display-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading level={2} size="2xl" id="display-heading">
            Buttons, Indicators &amp; Display Surfaces
          </Heading>
          <Text size="sm" muted>
            Interactive <Code>Button</Code>, <Code>IconButton</Code>, <Code>ButtonGroup</Code>,{' '}
            <Code>Badge</Code>, <Code>Tag</Code>, <Code>StatusDot</Code>, <Code>Avatar</Code>,{' '}
            <Code>Card</Code>, <Code>Skeleton</Code>, and <Code>ProgressBar</Code>.
          </Text>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              Buttons &amp; Grouped Actions
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="4">
              <Stack direction="horizontal" wrap="wrap" gap="2" align="center">
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
                <IconButton aria-label="Add workspace item" variant="outline">
                  +
                </IconButton>
              </Stack>

              <Stack direction="horizontal" wrap="wrap" gap="3" align="center">
                <Button
                  variant="primary"
                  size="sm"
                  loading={isLoading}
                  loadingText="Verifying..."
                  onClick={handleSimulatedAction}
                >
                  Verify Bundle
                </Button>
                <ButtonGroup attached size="sm" variant="outline" aria-label="Text alignment">
                  <Button>Left</Button>
                  <Button>Center</Button>
                  <Button>Right</Button>
                </ButtonGroup>
              </Stack>

              <div
                className="space-y-3 border-t pt-4"
                style={{ borderColor: 'var(--inpsrcl-color-border)' }}
              >
                <Stack direction="horizontal" wrap="wrap" gap="2">
                  <Badge tone="accent" variant="solid">
                    Release v1.0
                  </Badge>
                  <Badge tone="success" variant="subtle" dot>
                    Healthy
                  </Badge>
                  <Badge tone="info" variant="outline">
                    Type-Safe
                  </Badge>
                  <Badge tone="warning" variant="subtle">
                    Beta
                  </Badge>
                  <Badge tone="danger" variant="subtle">
                    Blocked
                  </Badge>
                </Stack>

                <Stack direction="horizontal" wrap="wrap" gap="2" align="center">
                  {tags.map((item) => (
                    <Tag
                      key={item}
                      tone="accent"
                      variant="subtle"
                      dismissible
                      onDismiss={() => setTags((prev) => prev.filter((t) => t !== item))}
                    >
                      {item}
                    </Tag>
                  ))}
                  {tags.length < INITIAL_TAGS.length && (
                    <Button size="xs" variant="ghost" onClick={() => setTags(INITIAL_TAGS)}>
                      Restore tags
                    </Button>
                  )}
                </Stack>

                <Stack direction="horizontal" wrap="wrap" gap="4" align="center">
                  <StatusDot status="online" pulse label="Registry Online" />
                  <StatusDot status="away" label="Standby" />
                  <StatusDot status="busy" label="Building" />
                  <StatusDot status="offline" label="Offline" />
                </Stack>
              </div>
            </Stack>
          </Card.Body>
        </Card>

        <Card variant="outlined" padding="md">
          <Card.Header>
            <Heading level={3} size="lg">
              Avatars, Cards, Skeleton &amp; Progress
            </Heading>
          </Card.Header>
          <Card.Body>
            <Stack gap="5">
              <Stack direction="horizontal" wrap="wrap" gap="3" align="center">
                <Avatar name="Ada Lovelace" size="sm" tone="accent" status="online" />
                <Avatar name="Grace Hopper" size="md" tone="info" status="busy" ring />
                <Avatar name="Alan Turing" size="lg" tone="success" shape="rounded" />
                <Avatar name="Margaret Hamilton" size="lg" tone="warning" shape="square" />
              </Stack>

              <div className="grid gap-3 sm:grid-cols-2">
                {(['esm', 'cjs'] as const).map((target) => (
                  <Card
                    key={target}
                    variant="outlined"
                    padding="sm"
                    interactive
                    selected={selectedCard === target}
                    onClick={() => setSelectedCard(target)}
                  >
                    <Card.Header>
                      <Text size="sm" weight="semibold">
                        {target === 'esm' ? 'ESM Tree-Shakeable' : 'CommonJS Fallback'}
                      </Text>
                    </Card.Header>
                    <Card.Body>
                      <Text size="xs" muted>
                        {target === 'esm'
                          ? 'Imports single components cleanly via dist/index.js.'
                          : 'Compatible with Node CJS tooling via dist/index.cjs.'}
                      </Text>
                    </Card.Body>
                  </Card>
                ))}
              </div>

              <div className="space-y-3">
                <ProgressBar
                  label="Release Asset Verification"
                  value={progress}
                  showValue
                  tone="accent"
                  striped
                  animated
                />
                <Stack direction="horizontal" gap="2" align="center">
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setProgress((v) => Math.max(0, v - 15))}
                  >
                    -15%
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setProgress((v) => Math.min(100, v + 15))}
                  >
                    +15%
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => setShowSkeleton((prev) => !prev)}
                  >
                    {showSkeleton ? 'Hide Skeleton' : 'Preview Skeleton'}
                  </Button>
                </Stack>

                {showSkeleton ? (
                  <Box p="3" border radius="md" bg="bgSubtle">
                    <Stack direction="horizontal" gap="3" align="center">
                      <Skeleton variant="circle" width={36} height={36} />
                      <Box w="full">
                        <Skeleton variant="text" lines={2} width="85%" />
                      </Box>
                    </Stack>
                  </Box>
                ) : (
                  <ProgressBar label="Continuous CI Stream" indeterminate tone="info" size="sm" />
                )}
              </div>
            </Stack>
          </Card.Body>
        </Card>
      </div>
    </section>
  );
}
