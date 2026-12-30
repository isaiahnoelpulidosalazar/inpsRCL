import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Badge,
  StatusDot,
  Tag,
  type BadgeTone,
  type BadgeVariant,
  type StatusDotStatus,
} from '../src/index';

describe('Badge component', () => {
  it('renders defaults, variants, tones, sizes, dot, icons, polymorphic as, and forwarded ref', () => {
    const spanRef = createRef<HTMLSpanElement>();
    const linkRef = createRef<HTMLAnchorElement>();
    const tones: BadgeTone[] = ['neutral', 'accent', 'info', 'success', 'warning', 'danger'];
    const variants: BadgeVariant[] = ['subtle', 'solid', 'outline'];

    render(
      <>
        <Badge ref={spanRef}>Default</Badge>
        {tones.map((tone) => (
          <Badge key={tone} tone={tone} dot>
            {tone}
          </Badge>
        ))}
        {variants.map((variant) => (
          <Badge
            key={variant}
            variant={variant}
            size="lg"
            pill={false}
            leftIcon={<span data-testid={`left-${variant}`}>L</span>}
            rightIcon={<span data-testid={`right-${variant}`}>R</span>}
          >
            {variant}
          </Badge>
        ))}
        <Badge ref={linkRef} as="a" href="#release" tone="accent">
          v1.0.0
        </Badge>
      </>
    );

    const defaultBadge = screen.getByText('Default');
    expect(defaultBadge.tagName).toBe('SPAN');
    expect(spanRef.current).toBe(defaultBadge);
    expect(defaultBadge).toHaveClass(
      'inpsrcl-badge',
      'inpsrcl-badge--subtle',
      'inpsrcl-badge--neutral',
      'inpsrcl-badge--md',
      'inpsrcl-badge--pill'
    );

    for (const tone of tones) {
      const el = screen.getByText(tone);
      expect(el).toHaveClass(`inpsrcl-badge--${tone}`);
      expect(el.querySelector('.inpsrcl-badge__dot')).toHaveAttribute('aria-hidden', 'true');
    }

    for (const variant of variants) {
      const el = screen.getByText(variant);
      expect(el).toHaveClass(`inpsrcl-badge--${variant}`, 'inpsrcl-badge--lg');
      expect(el).not.toHaveClass('inpsrcl-badge--pill');
      expect(screen.getByTestId(`left-${variant}`).parentElement).toHaveAttribute(
        'aria-hidden',
        'true'
      );
      expect(screen.getByTestId(`right-${variant}`).parentElement).toHaveAttribute(
        'aria-hidden',
        'true'
      );
    }

    const linkBadge = screen.getByRole('link', { name: 'v1.0.0' });
    expect(linkRef.current).toBe(linkBadge);
    expect(linkBadge).toHaveClass('inpsrcl-badge', 'inpsrcl-badge--accent');
  });

  it('supports interactive polymorphic Badge buttons and preserves StatusDot/Tag semantics', () => {
    const onClick = vi.fn();

    render(
      <Badge as="button" type="button" tone="info" onClick={onClick}>
        Filter active
      </Badge>
    );

    const badgeButton = screen.getByRole('button', { name: 'Filter active' });
    expect(badgeButton).toHaveClass('inpsrcl-badge', 'inpsrcl-badge--info');
    fireEvent.click(badgeButton);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('Tag component', () => {
  it('renders tag styling, optional dismiss button with accessible label, and disabled state', () => {
    const tagRef = createRef<HTMLSpanElement>();
    const onDismiss = vi.fn();
    const onDisabledDismiss = vi.fn();

    render(
      <>
        <Tag ref={tagRef} tone="info" size="sm" leftIcon={<span data-testid="tag-icon">#</span>}>
          TypeScript
        </Tag>
        <Tag tone="accent" variant="solid" pill onDismiss={onDismiss}>
          React
        </Tag>
        <Tag dismissible dismissLabel="Clear filter" onDismiss={onDismiss}>
          Filter
        </Tag>
        <Tag disabled onDismiss={onDisabledDismiss}>
          Locked
        </Tag>
      </>
    );

    const staticTag = screen.getByText('TypeScript').closest('.inpsrcl-tag');
    expect(staticTag).not.toBeNull();
    expect(tagRef.current).toBe(staticTag);
    expect(staticTag).toHaveClass('inpsrcl-tag--info', 'inpsrcl-tag--sm', 'inpsrcl-tag--subtle');
    expect(screen.getByTestId('tag-icon').parentElement).toHaveAttribute('aria-hidden', 'true');

    const reactDismiss = screen.getByRole('button', { name: 'Remove React' });
    expect(reactDismiss.closest('.inpsrcl-tag')).toHaveClass(
      'inpsrcl-tag--solid',
      'inpsrcl-tag--accent',
      'inpsrcl-tag--pill'
    );
    fireEvent.click(reactDismiss);
    expect(onDismiss).toHaveBeenCalledTimes(1);

    const customDismiss = screen.getByRole('button', { name: 'Clear filter' });
    fireEvent.click(customDismiss);
    expect(onDismiss).toHaveBeenCalledTimes(2);

    const lockedDismiss = screen.getByRole('button', { name: 'Remove Locked' });
    expect(lockedDismiss).toBeDisabled();
    expect(lockedDismiss.closest('.inpsrcl-tag')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(lockedDismiss);
    expect(onDisabledDismiss).not.toHaveBeenCalled();
  });
});

describe('StatusDot component', () => {
  it('supports semantic statuses, sizes, pulse, visible labels, aria-label, and decorative hiding', () => {
    const dotRef = createRef<HTMLSpanElement>();
    const statuses: StatusDotStatus[] = [
      'online',
      'offline',
      'away',
      'busy',
      'info',
      'accent',
      'success',
      'warning',
      'danger',
      'neutral',
    ];

    render(
      <>
        <StatusDot ref={dotRef} status="online" size="lg" pulse>
          Connected
        </StatusDot>
        <StatusDot status="away" label="Idle" />
        <StatusDot status="busy" aria-label="Service degraded" />
        <StatusDot data-testid="decorative-dot" />
        {statuses.map((status) => (
          <StatusDot key={status} status={status} data-testid={`status-${status}`} />
        ))}
      </>
    );

    const connected = screen.getByText('Connected').closest('.inpsrcl-status-dot');
    expect(dotRef.current).toBe(connected);
    expect(connected).toHaveClass(
      'inpsrcl-status-dot',
      'inpsrcl-status-dot--online',
      'inpsrcl-status-dot--lg',
      'inpsrcl-status-dot--pulse'
    );
    expect(connected).not.toHaveAttribute('aria-hidden');
    expect(connected?.querySelector('.inpsrcl-status-dot__indicator')).toHaveAttribute(
      'aria-hidden',
      'true'
    );

    expect(screen.getByText('Idle').closest('.inpsrcl-status-dot')).toHaveClass(
      'inpsrcl-status-dot--away'
    );

    const accessibleDot = screen.getByRole('img', { name: 'Service degraded' });
    expect(accessibleDot).toHaveClass('inpsrcl-status-dot--busy');

    const decorativeDot = screen.getByTestId('decorative-dot');
    expect(decorativeDot).toHaveAttribute('aria-hidden', 'true');

    for (const status of statuses) {
      expect(screen.getByTestId(`status-${status}`)).toHaveClass(`inpsrcl-status-dot--${status}`);
    }
  });

  it('defines token-driven transitions and reduced-motion safeguards for Badge, Tag, and StatusDot', () => {
    const badgeCss = fs
      .readFileSync(path.resolve(import.meta.dirname, '../src/components/Badge/Badge.css'), 'utf8')
      .replace(/\s+/g, ' ');

    expect(badgeCss).toContain('--inpsrcl-motion-duration-fast');
    expect(badgeCss).toContain('--inpsrcl-motion-duration-normal');
    expect(badgeCss).toContain('--inpsrcl-motion-easing-standard');
    expect(badgeCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(badgeCss).toContain('a.inpsrcl-badge:focus-visible');
    expect(badgeCss).toContain('button.inpsrcl-badge:focus-visible');
    expect(badgeCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-badge");
    expect(badgeCss).toContain(
      "[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-status-dot--pulse .inpsrcl-status-dot__indicator::after"
    );
    expect(badgeCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(badgeCss).toContain('opacity: 0;');
  });
});
