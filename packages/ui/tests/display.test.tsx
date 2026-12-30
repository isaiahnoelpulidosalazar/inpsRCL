import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Avatar,
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Code,
  Heading,
  IconButton,
  ProgressBar,
  Skeleton,
  Tag,
  Text,
  getAvatarInitials,
  type AvatarShape,
  type AvatarSize,
  type AvatarStatus,
  type AvatarTone,
  type BadgeTone,
  type BadgeVariant,
  type ButtonSize,
  type ButtonVariant,
  type CardElevation,
  type CardVariant,
  type ProgressBarSize,
  type ProgressBarTone,
  type SkeletonVariant,
} from '../src/index';

describe('Typography display components (Heading, Text, Code)', () => {
  it('renders Heading levels, token styling, truncation, polymorphic override, and ref', () => {
    const headingRef = createRef<HTMLHeadingElement>();
    const customRef = createRef<HTMLSpanElement>();

    const { rerender } = render(
      <Heading ref={headingRef} level={2} align="right" truncate>
        Section Overview
      </Heading>
    );

    const h2 = screen.getByRole('heading', { level: 2, name: 'Section Overview' });
    expect(h2.tagName).toBe('H2');
    expect(headingRef.current).toBe(h2);
    expect(h2).toHaveClass(
      'inpsrcl-heading',
      'inpsrcl-heading--h2',
      'inpsrcl-typography--truncate'
    );
    expect(h2.style.textAlign).toBe('right');
    expect(h2.style.fontSize).toBe('var(--inpsrcl-text-2xl, 1.5rem)');

    rerender(
      <Heading ref={customRef} as="span" level={5} size="lg" weight="semibold">
        Inline Heading
      </Heading>
    );

    const spanHeading = screen.getByText('Inline Heading');
    expect(spanHeading.tagName).toBe('SPAN');
    expect(customRef.current).toBe(spanHeading);
    expect(spanHeading).toHaveClass('inpsrcl-heading', 'inpsrcl-heading--h5');
    expect(spanHeading.style.fontSize).toBe('var(--inpsrcl-text-lg, 1.125rem)');
    expect(spanHeading.style.fontWeight).toBe('var(--inpsrcl-weight-semibold, 600)');
  });

  it('renders Text with muted state, decorations, lineClamp, and Code in inline/block modes', () => {
    const textRef = createRef<HTMLParagraphElement>();
    const inlineCodeRef = createRef<HTMLElement>();
    const blockCodeRef = createRef<HTMLPreElement>();

    render(
      <>
        <Text ref={textRef} muted italic underline transform="capitalize" lineClamp={2} size="sm">
          concise summary copy
        </Text>
        <Code ref={inlineCodeRef} variant="plain" data-testid="inline-code">
          pnpm build
        </Code>
        <Code ref={blockCodeRef} block variant="outline" size="xs" data-testid="block-code">
          {"export * from './Avatar';"}
        </Code>
      </>
    );

    const paragraph = screen.getByText('concise summary copy');
    expect(paragraph.tagName).toBe('P');
    expect(textRef.current).toBe(paragraph);
    expect(paragraph).toHaveClass(
      'inpsrcl-text',
      'inpsrcl-text--muted',
      'inpsrcl-typography--clamp'
    );
    expect(paragraph.style.fontStyle).toBe('italic');
    expect(paragraph.style.textDecoration).toBe('underline');
    expect(paragraph.style.textTransform).toBe('capitalize');
    expect(paragraph.style.getPropertyValue('--inpsrcl-line-clamp')).toBe('2');

    const inlineCode = screen.getByTestId('inline-code');
    expect(inlineCode.tagName).toBe('CODE');
    expect(inlineCodeRef.current).toBe(inlineCode);
    expect(inlineCode).toHaveClass('inpsrcl-code', 'inpsrcl-code--inline', 'inpsrcl-code--plain');

    const blockCode = screen.getByTestId('block-code');
    expect(blockCode.tagName).toBe('PRE');
    expect(blockCodeRef.current).toBe(blockCode);
    expect(blockCode).toHaveClass('inpsrcl-code', 'inpsrcl-code--block', 'inpsrcl-code--outline');
    expect(blockCode.querySelector('code')?.textContent).toBe("export * from './Avatar';");
  });
});

describe('Button, IconButton, and ButtonGroup components', () => {
  it('renders Button variants, sizes, icons, loading state, disabled link handling, and ref', () => {
    const btnRef = createRef<HTMLButtonElement>();
    const onSave = vi.fn();
    const onDisabledLink = vi.fn();
    const variants: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'danger'];
    const sizes: ButtonSize[] = ['xs', 'sm', 'md', 'lg'];

    render(
      <>
        <Button
          ref={btnRef}
          leftIcon={<span data-testid="btn-left">+</span>}
          rightIcon={<span data-testid="btn-right">→</span>}
          onClick={onSave}
        >
          Create
        </Button>
        {variants.map((variant) => (
          <Button key={variant} variant={variant}>
            {`v-${variant}`}
          </Button>
        ))}
        {sizes.map((size) => (
          <Button key={size} size={size}>
            {`s-${size}`}
          </Button>
        ))}
        <Button loading loadingText="Submitting" spinnerPlacement="end">
          Submit
        </Button>
        <Button as="a" href="#docs" disabled onClick={onDisabledLink}>
          Disabled Anchor
        </Button>
      </>
    );

    const createBtn = screen.getByRole('button', { name: 'Create' });
    expect(btnRef.current).toBe(createBtn);
    expect(createBtn).toHaveAttribute('type', 'button');
    expect(screen.getByTestId('btn-left').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('btn-right').parentElement).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(createBtn);
    expect(onSave).toHaveBeenCalledTimes(1);

    for (const variant of variants) {
      expect(screen.getByRole('button', { name: `v-${variant}` })).toHaveClass(
        `inpsrcl-button--${variant}`
      );
    }
    for (const size of sizes) {
      expect(screen.getByRole('button', { name: `s-${size}` })).toHaveClass(
        `inpsrcl-button--${size}`
      );
    }

    const loadingBtn = screen.getByRole('button', { name: 'Submitting' });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true');
    expect(loadingBtn.lastElementChild).toHaveClass('inpsrcl-button__spinner');

    const disabledAnchor = screen.getByRole('link', { name: 'Disabled Anchor' });
    expect(disabledAnchor).toHaveAttribute('aria-disabled', 'true');
    expect(disabledAnchor).toHaveAttribute('tabindex', '-1');
    const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    disabledAnchor.dispatchEvent(clickEvent);
    expect(clickEvent.defaultPrevented).toBe(true);
    expect(onDisabledLink).not.toHaveBeenCalled();
  });

  it('renders IconButton with required aria-label, loading fallback, and ButtonGroup keyboard navigation', () => {
    const iconRef = createRef<HTMLButtonElement>();
    const groupRef = createRef<HTMLDivElement>();

    render(
      <ButtonGroup
        ref={groupRef}
        aria-label="Formatting controls"
        variant="outline"
        size="sm"
        attached
      >
        <Button>Cut</Button>
        <Button disabled>Copy</Button>
        <IconButton
          ref={iconRef}
          aria-label="Paste item"
          icon={<span data-testid="paste-icon">P</span>}
        />
        <IconButton
          aria-label="Syncing item"
          loading
          icon={<span data-testid="sync-icon">S</span>}
        />
      </ButtonGroup>
    );

    const group = screen.getByRole('group', { name: 'Formatting controls' });
    expect(groupRef.current).toBe(group);
    expect(group).toHaveClass(
      'inpsrcl-button-group',
      'inpsrcl-button-group--horizontal',
      'inpsrcl-button-group--attached'
    );

    const cutBtn = screen.getByRole('button', { name: 'Cut' });
    const copyBtn = screen.getByRole('button', { name: 'Copy' });
    const pasteBtn = screen.getByRole('button', { name: 'Paste item' });
    const syncBtn = screen.getByRole('button', { name: 'Syncing item' });

    expect(iconRef.current).toBe(pasteBtn);
    expect(cutBtn).toHaveClass('inpsrcl-button--outline', 'inpsrcl-button--sm');
    expect(pasteBtn).toHaveClass('inpsrcl-icon-button', 'inpsrcl-button--icon-only');
    expect(copyBtn).toBeDisabled();
    expect(syncBtn).toBeDisabled();
    expect(screen.queryByTestId('sync-icon')).not.toBeInTheDocument();

    cutBtn.focus();
    expect(document.activeElement).toBe(cutBtn);
    fireEvent.keyDown(cutBtn, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(pasteBtn);
    fireEvent.keyDown(pasteBtn, { key: 'Home' });
    expect(document.activeElement).toBe(cutBtn);
    fireEvent.keyDown(cutBtn, { key: 'End' });
    expect(document.activeElement).toBe(pasteBtn);
  });
});

describe('Badge and Tag components', () => {
  it('renders Badge tones, variants, pill, dot, icons, and Tag dismissal with disabled guards', () => {
    const badgeRef = createRef<HTMLSpanElement>();
    const tagRef = createRef<HTMLSpanElement>();
    const onDismiss = vi.fn();
    const onBlockedDismiss = vi.fn();
    const tones: BadgeTone[] = ['neutral', 'accent', 'info', 'success', 'warning', 'danger'];
    const variants: BadgeVariant[] = ['subtle', 'solid', 'outline'];

    render(
      <>
        <Badge ref={badgeRef} dot tone="success" variant="outline" size="lg" pill={false}>
          Healthy
        </Badge>
        {tones.map((tone) => (
          <Badge key={tone} tone={tone} data-testid={`badge-${tone}`}>
            {tone}
          </Badge>
        ))}
        {variants.map((variant) => (
          <Badge key={variant} variant={variant} data-testid={`badge-v-${variant}`}>
            {variant}
          </Badge>
        ))}
        <Tag ref={tagRef} tone="accent" size="md" onDismiss={onDismiss}>
          Design System
        </Tag>
        <Tag dismissible dismissLabel="Remove filter tag" onDismiss={onDismiss}>
          Active
        </Tag>
        <Tag disabled onDismiss={onBlockedDismiss}>
          Archived
        </Tag>
      </>
    );

    const healthyBadge = screen.getByText('Healthy');
    expect(badgeRef.current).toBe(healthyBadge);
    expect(healthyBadge).toHaveClass(
      'inpsrcl-badge',
      'inpsrcl-badge--success',
      'inpsrcl-badge--outline',
      'inpsrcl-badge--lg'
    );
    expect(healthyBadge).not.toHaveClass('inpsrcl-badge--pill');
    expect(healthyBadge.querySelector('.inpsrcl-badge__dot')).toHaveAttribute(
      'aria-hidden',
      'true'
    );

    for (const tone of tones) {
      expect(screen.getByTestId(`badge-${tone}`)).toHaveClass(`inpsrcl-badge--${tone}`);
    }
    for (const variant of variants) {
      expect(screen.getByTestId(`badge-v-${variant}`)).toHaveClass(`inpsrcl-badge--${variant}`);
    }

    const designTag = screen.getByText('Design System').closest('.inpsrcl-tag');
    expect(tagRef.current).toBe(designTag);
    expect(designTag).toHaveClass('inpsrcl-tag--accent', 'inpsrcl-tag--md');

    fireEvent.click(screen.getByRole('button', { name: 'Remove Design System' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter tag' }));
    expect(onDismiss).toHaveBeenCalledTimes(2);

    const archivedBtn = screen.getByRole('button', { name: 'Remove Archived' });
    expect(archivedBtn).toBeDisabled();
    expect(archivedBtn.closest('.inpsrcl-tag')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(archivedBtn);
    expect(onBlockedDismiss).not.toHaveBeenCalled();
  });
});

describe('Avatar component', () => {
  it('computes initials via getAvatarInitials and handles image, error fallback, and custom fallback', () => {
    expect(getAvatarInitials('Ada Lovelace')).toBe('AL');
    expect(getAvatarInitials('Cher')).toBe('C');
    expect(getAvatarInitials('  Grace Murray Hopper  ')).toBe('GH');
    expect(getAvatarInitials('   ')).toBe('');

    const avatarRef = createRef<HTMLSpanElement>();
    const onImageError = vi.fn();

    const { rerender } = render(
      <Avatar
        ref={avatarRef}
        src="https://example.com/ada.png"
        name="Ada Lovelace"
        imgProps={{ onError: onImageError }}
        data-testid="ada-avatar"
      />
    );

    const root = screen.getByTestId('ada-avatar');
    expect(avatarRef.current).toBe(root);
    const img = screen.getByRole('img', { name: 'Ada Lovelace' });
    expect(img).toHaveAttribute('src', 'https://example.com/ada.png');
    expect(img).toHaveClass('inpsrcl-avatar__image');

    fireEvent.error(img);
    expect(onImageError).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('img', { name: 'Ada Lovelace' })).toBe(root);
    expect(root).toHaveTextContent('AL');
    expect(root.querySelector('.inpsrcl-avatar__initials')).toHaveAttribute('aria-hidden', 'true');

    rerender(
      <Avatar
        ref={avatarRef}
        src="https://example.com/ada-v2.png"
        name="Ada Lovelace"
        data-testid="ada-avatar"
      />
    );
    expect(screen.getByRole('img', { name: 'Ada Lovelace' }).tagName).toBe('IMG');

    rerender(<Avatar name="Linus Torvalds" fallback={<span>LT*</span>} data-testid="custom-fb" />);
    expect(screen.getByTestId('custom-fb')).toHaveTextContent('LT*');
  });

  it('supports sizes, shapes, tones, ring, presence status, and decorative default icon', () => {
    const sizes: AvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];
    const shapes: AvatarShape[] = ['circle', 'rounded', 'square'];
    const tones: AvatarTone[] = ['neutral', 'accent', 'info', 'success', 'warning', 'danger'];
    const statuses: AvatarStatus[] = ['online', 'offline', 'away', 'busy'];

    render(
      <>
        {sizes.map((size) => (
          <Avatar key={size} name="Sam Lee" size={size} data-testid={`av-size-${size}`} />
        ))}
        {shapes.map((shape) => (
          <Avatar key={shape} name="Sam Lee" shape={shape} data-testid={`av-shape-${shape}`} />
        ))}
        {tones.map((tone) => (
          <Avatar key={tone} name="Sam Lee" tone={tone} data-testid={`av-tone-${tone}`} />
        ))}
        {statuses.map((status) => (
          <Avatar
            key={status}
            name={`User ${status}`}
            status={status}
            statusLabel={`Status: ${status}`}
            ring={status === 'online'}
            data-testid={`av-status-${status}`}
          />
        ))}
        <Avatar data-testid="decorative-avatar" />
      </>
    );

    for (const size of sizes) {
      expect(screen.getByTestId(`av-size-${size}`)).toHaveClass(`inpsrcl-avatar--${size}`);
    }
    for (const shape of shapes) {
      expect(screen.getByTestId(`av-shape-${shape}`)).toHaveClass(`inpsrcl-avatar--${shape}`);
    }
    for (const tone of tones) {
      expect(screen.getByTestId(`av-tone-${tone}`)).toHaveClass(`inpsrcl-avatar--${tone}`);
    }
    for (const status of statuses) {
      const av = screen.getByTestId(`av-status-${status}`);
      expect(av.querySelector('.inpsrcl-avatar__status')).toHaveClass(
        `inpsrcl-avatar__status--${status}`
      );
      expect(screen.getByRole('img', { name: `Status: ${status}` })).toBeInTheDocument();
    }
    expect(screen.getByTestId('av-status-online')).toHaveClass('inpsrcl-avatar--ring');

    const decorative = screen.getByTestId('decorative-avatar');
    expect(decorative).toHaveAttribute('aria-hidden', 'true');
    expect(decorative.querySelector('.inpsrcl-avatar__fallback-icon')).toBeInTheDocument();
  });

  it('supports interactive polymorphic Avatar triggers and token-driven motion with reduced-motion safeguards', () => {
    const onButtonClick = vi.fn();
    const avatarCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/Avatar/Avatar.css'),
      'utf8'
    );

    render(
      <>
        <Avatar as="button" type="button" name="Ada Lovelace" onClick={onButtonClick} />
        <Avatar as="a" href="#profile" name="Grace Hopper" />
      </>
    );

    const avatarButton = screen.getByRole('button', { name: 'Ada Lovelace' });
    expect(avatarButton).toHaveClass('inpsrcl-avatar');
    fireEvent.click(avatarButton);
    expect(onButtonClick).toHaveBeenCalledTimes(1);

    const avatarLink = screen.getByRole('link', { name: 'Grace Hopper' });
    expect(avatarLink).toHaveClass('inpsrcl-avatar');
    expect(avatarLink).toHaveAttribute('href', '#profile');

    expect(avatarCss).toContain('--inpsrcl-motion-duration-fast');
    expect(avatarCss).toContain('--inpsrcl-motion-duration-normal');
    expect(avatarCss).toContain('--inpsrcl-motion-easing-enter');
    expect(avatarCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(avatarCss).toContain('button.inpsrcl-avatar:focus-visible');
    expect(avatarCss).toContain('a.inpsrcl-avatar:focus-visible');
    expect(avatarCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-avatar");
    expect(avatarCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});

describe('Card compound component', () => {
  it('renders variants, elevations, divided sections, interactive keyboard handling, and refs', () => {
    const cardRef = createRef<HTMLDivElement>();
    const onCardClick = vi.fn();
    const onNestedAction = vi.fn();
    const variants: CardVariant[] = ['elevated', 'outlined', 'filled', 'ghost'];
    const elevations: CardElevation[] = ['none', 'xs', 'sm', 'md', 'lg', 'xl'];

    render(
      <>
        <Card
          ref={cardRef}
          variant="outlined"
          hoverElevation="lg"
          divided
          selected
          interactive
          onClick={onCardClick}
          data-testid="interactive-card"
        >
          <CardHeader
            title="Release 1.0"
            subtitle="Ready for publish"
            action={
              <button type="button" onClick={onNestedAction}>
                Inspect
              </button>
            }
          />
          <CardBody>Package verification complete.</CardBody>
          <CardFooter align="between">
            <span>inpsrcl</span>
            <span>0 deps</span>
          </CardFooter>
        </Card>
        {variants.map((variant) => (
          <Card key={variant} variant={variant} data-testid={`card-v-${variant}`}>
            <Card.Body>{variant}</Card.Body>
          </Card>
        ))}
        {elevations.map((elevation) => (
          <Card key={elevation} elevation={elevation} data-testid={`card-e-${elevation}`}>
            {elevation}
          </Card>
        ))}
      </>
    );

    const card = screen.getByTestId('interactive-card');
    expect(cardRef.current).toBe(card);
    expect(card).toHaveAttribute('role', 'button');
    expect(card).toHaveAttribute('tabindex', '0');
    expect(card).toHaveClass(
      'inpsrcl-card--outlined',
      'inpsrcl-card--interactive',
      'inpsrcl-card--selected'
    );
    expect(card.style.getPropertyValue('--inpsrcl-card-hover-shadow')).toBe(
      'var(--inpsrcl-shadow-lg)'
    );
    expect(card.querySelector('.inpsrcl-card__header')).toHaveClass(
      'inpsrcl-card__header--divided'
    );
    expect(card.querySelector('.inpsrcl-card__footer')).toHaveClass(
      'inpsrcl-card__footer--divided',
      'inpsrcl-card__footer--align-between'
    );

    fireEvent.click(card);
    fireEvent.keyDown(card, { key: 'Enter' });
    fireEvent.keyDown(card, { key: ' ' });
    expect(onCardClick).toHaveBeenCalledTimes(3);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Inspect' }), { key: 'Enter' });
    expect(onCardClick).toHaveBeenCalledTimes(3);

    for (const variant of variants) {
      expect(screen.getByTestId(`card-v-${variant}`)).toHaveClass(`inpsrcl-card--${variant}`);
    }
    for (const elevation of elevations) {
      expect(screen.getByTestId(`card-e-${elevation}`)).toHaveClass(
        `inpsrcl-card--elevation-${elevation}`
      );
    }
  });
});

describe('Skeleton and ProgressBar feedback components', () => {
  it('renders Skeleton shapes, multi-line groups, animation toggle, and accessible status labels', () => {
    const skelRef = createRef<HTMLSpanElement>();
    const variants: SkeletonVariant[] = ['text', 'circle', 'rect'];

    render(
      <>
        <Skeleton ref={skelRef} data-testid="skel-default" />
        {variants.map((variant) => (
          <Skeleton
            key={variant}
            variant={variant}
            width={variant === 'circle' ? 40 : 'full'}
            height={variant === 'circle' ? 40 : 16}
            animated={variant !== 'rect'}
            data-testid={`skel-${variant}`}
          />
        ))}
        <Skeleton lines={4} lineGap={2} data-testid="skel-lines" />
        <Skeleton label="Loading analytics" />
      </>
    );

    const defaultSkel = screen.getByTestId('skel-default');
    expect(skelRef.current).toBe(defaultSkel);
    expect(defaultSkel).toHaveAttribute('aria-hidden', 'true');
    expect(defaultSkel).toHaveClass('inpsrcl-skeleton--text', 'inpsrcl-skeleton--animated');

    expect(screen.getByTestId('skel-circle')).toHaveClass('inpsrcl-skeleton--circle');
    expect(screen.getByTestId('skel-rect')).not.toHaveClass('inpsrcl-skeleton--animated');

    const multiline = screen.getByTestId('skel-lines');
    expect(multiline).toHaveClass('inpsrcl-skeleton-group');
    expect(multiline.style.gap).toBe('var(--inpsrcl-space-2, 0.5rem)');
    expect(multiline.querySelectorAll('.inpsrcl-skeleton--text')).toHaveLength(4);

    const status = screen.getByRole('status', { name: 'Loading analytics' });
    expect(status).toHaveAttribute('aria-busy', 'true');
  });

  it('renders ProgressBar determinate ARIA attributes, indeterminate mode, tones, and sizes', () => {
    const progressRef = createRef<HTMLDivElement>();
    const tones: ProgressBarTone[] = ['accent', 'neutral', 'info', 'success', 'warning', 'danger'];
    const sizes: ProgressBarSize[] = ['xs', 'sm', 'md', 'lg'];

    render(
      <>
        <ProgressBar
          ref={progressRef}
          label="Build progress"
          value={75}
          showValue
          striped
          animated
          data-testid="det-progress"
        />
        <ProgressBar aria-label="Indexing workspace" indeterminate data-testid="indet-progress" />
        {tones.map((tone) => (
          <ProgressBar
            key={tone}
            aria-label={`p-tone-${tone}`}
            value={50}
            tone={tone}
            data-testid={`p-tone-${tone}`}
          />
        ))}
        {sizes.map((size) => (
          <ProgressBar
            key={size}
            aria-label={`p-size-${size}`}
            value={50}
            size={size}
            data-testid={`p-size-${size}`}
          />
        ))}
      </>
    );

    expect(progressRef.current).toBe(screen.getByTestId('det-progress'));
    const detBar = screen.getByRole('progressbar', { name: 'Build progress' });
    expect(detBar).toHaveAttribute('aria-valuemin', '0');
    expect(detBar).toHaveAttribute('aria-valuemax', '100');
    expect(detBar).toHaveAttribute('aria-valuenow', '75');
    expect(screen.getByText('75%')).toHaveClass('inpsrcl-progress__value');
    expect(detBar.querySelector('.inpsrcl-progress__fill')).toHaveClass(
      'inpsrcl-progress__fill--striped',
      'inpsrcl-progress__fill--animated'
    );

    const indetBar = screen.getByRole('progressbar', { name: 'Indexing workspace' });
    expect(indetBar).not.toHaveAttribute('aria-valuenow');
    expect(indetBar).toHaveAttribute('data-indeterminate', 'true');

    for (const tone of tones) {
      expect(screen.getByTestId(`p-tone-${tone}`)).toHaveClass(`inpsrcl-progress--${tone}`);
    }
    for (const size of sizes) {
      expect(screen.getByTestId(`p-size-${size}`)).toHaveClass(`inpsrcl-progress--${size}`);
    }
  });
});
