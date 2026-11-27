import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import {
  ProgressBar,
  Skeleton,
  type ProgressBarSize,
  type ProgressBarTone,
  type SkeletonVariant,
} from '../src/index';

describe('Skeleton component', () => {
  it('renders text, circle, and rect variants with animation toggle, dimensions, radius, and forwarded ref', () => {
    const ref = createRef<HTMLSpanElement>();
    const variants: SkeletonVariant[] = ['text', 'circle', 'rect'];

    render(
      <>
        <Skeleton ref={ref} data-testid="default-skeleton" />
        {variants.map((variant) => (
          <Skeleton
            key={variant}
            variant={variant}
            width={variant === 'circle' ? 48 : 'full'}
            height={variant === 'circle' ? 48 : 24}
            radius={variant === 'rect' ? 'lg' : undefined}
            animated={variant !== 'rect'}
            data-testid={`skeleton-${variant}`}
          />
        ))}
        <Skeleton as="div" label="Loading user profile" data-testid="accessible-skeleton" />
      </>
    );

    const defaultSkeleton = screen.getByTestId('default-skeleton');
    expect(ref.current).toBe(defaultSkeleton);
    expect(defaultSkeleton).toHaveClass(
      'insrcl-skeleton',
      'insrcl-skeleton--text',
      'insrcl-skeleton--animated'
    );
    expect(defaultSkeleton).toHaveAttribute('aria-hidden', 'true');

    const circle = screen.getByTestId('skeleton-circle');
    expect(circle).toHaveClass('insrcl-skeleton--circle', 'insrcl-skeleton--animated');
    expect(circle).toHaveStyle({ width: '48px', height: '48px' });

    const rect = screen.getByTestId('skeleton-rect');
    expect(rect).toHaveClass('insrcl-skeleton--rect');
    expect(rect).not.toHaveClass('insrcl-skeleton--animated');
    expect(rect).toHaveStyle({ width: '100%', height: '24px' });
    expect(rect.style.borderRadius).toContain('--insrcl-radius-lg');

    const accessible = screen.getByRole('status', { name: 'Loading user profile' });
    expect(accessible.tagName).toBe('DIV');
    expect(accessible).toHaveAttribute('aria-busy', 'true');
    expect(accessible).not.toHaveAttribute('aria-hidden');
  });

  it('renders multi-line text skeleton groups with configurable lineGap', () => {
    render(<Skeleton variant="text" lines={3} lineGap={4} data-testid="multiline-skeleton" />);

    const group = screen.getByTestId('multiline-skeleton');
    expect(group).toHaveClass('insrcl-skeleton-group');
    expect(group.style.gap).toBe('var(--insrcl-space-4, 1rem)');
    expect(group.querySelectorAll('.insrcl-skeleton--text')).toHaveLength(3);
  });
});

describe('ProgressBar component', () => {
  it('renders determinate ARIA progressbar attributes, clamped percentages, label linking, and custom formatting', () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <>
        <ProgressBar
          ref={ref}
          label="Uploading package"
          value={30}
          min={10}
          max={50}
          showValue
          valueText={(val, pct) => `${val} of 50 MB (${pct}%)`}
          data-testid="range-progress"
        />
        <ProgressBar aria-label="Clamped high" value={150} showValue />
        <ProgressBar
          aria-label="Custom value"
          value={3}
          max={5}
          showValue
          formatValue={(val) => `${val}/5 files`}
        />
      </>
    );

    const root = screen.getByTestId('range-progress');
    expect(ref.current).toBe(root);

    const bar = screen.getByRole('progressbar', { name: 'Uploading package' });
    expect(bar).toHaveAttribute('aria-valuemin', '10');
    expect(bar).toHaveAttribute('aria-valuemax', '50');
    expect(bar).toHaveAttribute('aria-valuenow', '30');
    expect(bar).toHaveAttribute('aria-valuetext', '30 of 50 MB (50%)');
    expect(bar).not.toHaveAttribute('data-indeterminate');

    const fill = bar.querySelector('.insrcl-progress__fill') as HTMLElement;
    expect(fill).toHaveStyle({ width: '50%' });
    expect(screen.getByText('50%')).toHaveClass('insrcl-progress__value');

    const clampedBar = screen.getByRole('progressbar', { name: 'Clamped high' });
    expect(clampedBar).toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByText('100%')).toBeInTheDocument();

    const customBar = screen.getByRole('progressbar', { name: 'Custom value' });
    expect(customBar).toHaveAttribute('aria-valuenow', '3');
    expect(screen.getByText('3/5 files')).toBeInTheDocument();
  });

  it('supports indeterminate mode, tones, sizes, radii, and striped/animated fills', () => {
    const tones: ProgressBarTone[] = ['accent', 'neutral', 'info', 'success', 'warning', 'danger'];
    const sizes: ProgressBarSize[] = ['xs', 'sm', 'md', 'lg'];

    render(
      <>
        <ProgressBar aria-label="Syncing" data-testid="implicit-indeterminate" />
        <ProgressBar
          aria-label="Processing"
          value={40}
          indeterminate
          tone="info"
          size="lg"
          radius="sm"
          data-testid="explicit-indeterminate"
        />
        <ProgressBar
          aria-label="Building"
          value={65}
          striped
          animated
          data-testid="striped-progress"
        />
        {tones.map((tone) => (
          <ProgressBar
            key={tone}
            aria-label={`tone-${tone}`}
            value={50}
            tone={tone}
            data-testid={`tone-${tone}`}
          />
        ))}
        {sizes.map((size) => (
          <ProgressBar
            key={size}
            aria-label={`size-${size}`}
            value={50}
            size={size}
            data-testid={`size-${size}`}
          />
        ))}
      </>
    );

    const implicitBar = screen.getByRole('progressbar', { name: 'Syncing' });
    expect(implicitBar).not.toHaveAttribute('aria-valuenow');
    expect(implicitBar).toHaveAttribute('data-indeterminate', 'true');
    expect(implicitBar.querySelector('.insrcl-progress__fill')).toHaveClass(
      'insrcl-progress__fill--indeterminate'
    );

    const explicitRoot = screen.getByTestId('explicit-indeterminate');
    expect(explicitRoot).toHaveClass(
      'insrcl-progress--info',
      'insrcl-progress--lg',
      'insrcl-progress--radius-sm'
    );
    const explicitBar = screen.getByRole('progressbar', { name: 'Processing' });
    expect(explicitBar).not.toHaveAttribute('aria-valuenow');
    expect(explicitBar).toHaveAttribute('data-indeterminate', 'true');

    const stripedBar = screen.getByRole('progressbar', { name: 'Building' });
    expect(stripedBar.querySelector('.insrcl-progress__fill')).toHaveClass(
      'insrcl-progress__fill--striped',
      'insrcl-progress__fill--animated'
    );

    for (const tone of tones) {
      expect(screen.getByTestId(`tone-${tone}`)).toHaveClass(`insrcl-progress--${tone}`);
    }

    for (const size of sizes) {
      expect(screen.getByTestId(`size-${size}`)).toHaveClass(`insrcl-progress--${size}`);
    }
  });
});
