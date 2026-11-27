import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  type CardElevation,
  type CardPadding,
  type CardVariant,
} from '../src/index';

describe('Card compound component', () => {
  it('renders default elevated card with padding, radius, and forwarded ref', () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <Card ref={ref} data-testid="default-card">
        Default content
      </Card>
    );

    const card = screen.getByTestId('default-card');
    expect(ref.current).toBe(card);
    expect(card.tagName).toBe('DIV');
    expect(card).toHaveClass(
      'insrcl-card',
      'insrcl-card--elevated',
      'insrcl-card--elevation-sm',
      'insrcl-card--padding-md',
      'insrcl-card--radius-lg'
    );
    expect(card).not.toHaveClass('insrcl-card--interactive', 'insrcl-card--selected');
  });

  it('supports all variants, elevation overrides, hoverElevation, padding, radius, fullWidth, and selected states', () => {
    const variants: CardVariant[] = ['elevated', 'outlined', 'filled', 'ghost'];
    const elevations: CardElevation[] = ['none', 'xs', 'sm', 'md', 'lg', 'xl'];
    const paddings: CardPadding[] = ['none', 'sm', 'md', 'lg'];

    render(
      <>
        {variants.map((variant) => (
          <Card key={variant} variant={variant} data-testid={`variant-${variant}`}>
            {variant}
          </Card>
        ))}
        {elevations.map((elevation) => (
          <Card key={elevation} elevation={elevation} data-testid={`elevation-${elevation}`}>
            {elevation}
          </Card>
        ))}
        {paddings.map((padding) => (
          <Card key={padding} padding={padding} data-testid={`padding-${padding}`}>
            {padding}
          </Card>
        ))}
        <Card
          as="article"
          variant="outlined"
          elevation="md"
          hoverElevation="xl"
          radius="xl"
          fullWidth
          selected
          interactive
          data-testid="custom-card"
        >
          Custom
        </Card>
      </>
    );

    expect(screen.getByTestId('variant-elevated')).toHaveClass('insrcl-card--elevation-sm');
    expect(screen.getByTestId('variant-outlined')).toHaveClass(
      'insrcl-card--outlined',
      'insrcl-card--elevation-none'
    );
    expect(screen.getByTestId('variant-filled')).toHaveClass(
      'insrcl-card--filled',
      'insrcl-card--elevation-none'
    );
    expect(screen.getByTestId('variant-ghost')).toHaveClass(
      'insrcl-card--ghost',
      'insrcl-card--elevation-none'
    );

    for (const elevation of elevations) {
      expect(screen.getByTestId(`elevation-${elevation}`)).toHaveClass(
        `insrcl-card--elevation-${elevation}`
      );
    }

    for (const padding of paddings) {
      expect(screen.getByTestId(`padding-${padding}`)).toHaveClass(
        `insrcl-card--padding-${padding}`
      );
    }

    const custom = screen.getByTestId('custom-card');
    expect(custom.tagName).toBe('ARTICLE');
    expect(custom).toHaveClass(
      'insrcl-card--outlined',
      'insrcl-card--elevation-md',
      'insrcl-card--radius-xl',
      'insrcl-card--full-width',
      'insrcl-card--selected',
      'insrcl-card--interactive'
    );
    expect(custom.style.getPropertyValue('--insrcl-card-hover-shadow')).toBe(
      'var(--insrcl-shadow-xl)'
    );
  });

  it('composes CardHeader, CardBody, and CardFooter via both named exports and Card.* dot notation', () => {
    const headerRef = createRef<HTMLElement>();
    const bodyRef = createRef<HTMLDivElement>();
    const footerRef = createRef<HTMLElement>();

    render(
      <>
        <Card divided padding="lg" data-testid="divided-card">
          <CardHeader
            ref={headerRef}
            as="header"
            title="Project Summary"
            subtitle="Updated 5 minutes ago"
            action={<button type="button">Edit</button>}
          />
          <CardBody ref={bodyRef} padding="sm">
            Main body content
          </CardBody>
          <CardFooter ref={footerRef} as="footer" align="between" gap="md" wrap={false}>
            <span>Status: Active</span>
            <button type="button">Open</button>
          </CardFooter>
        </Card>

        <Card data-testid="dot-card">
          <Card.Header divider>Dot Header</Card.Header>
          <Card.Body>Dot Body</Card.Body>
          <Card.Footer align="end" divider>
            Dot Footer
          </Card.Footer>
        </Card>
      </>
    );

    expect(headerRef.current?.tagName).toBe('HEADER');
    expect(headerRef.current).toHaveClass('insrcl-card__header', 'insrcl-card__header--divided');
    expect(screen.getByText('Project Summary')).toHaveClass('insrcl-card__title');
    expect(screen.getByText('Updated 5 minutes ago')).toHaveClass('insrcl-card__subtitle');
    expect(screen.getByRole('button', { name: 'Edit' }).parentElement).toHaveClass(
      'insrcl-card__header-action'
    );

    expect(bodyRef.current).toHaveClass('insrcl-card__body', 'insrcl-card__section--padding-sm');
    expect(bodyRef.current).toHaveTextContent('Main body content');

    expect(footerRef.current?.tagName).toBe('FOOTER');
    expect(footerRef.current).toHaveClass(
      'insrcl-card__footer',
      'insrcl-card__footer--divided',
      'insrcl-card__footer--align-between',
      'insrcl-card__footer--gap-md'
    );
    expect(footerRef.current).not.toHaveClass('insrcl-card__footer--wrap');

    const dotCard = screen.getByTestId('dot-card');
    expect(dotCard.querySelector('.insrcl-card__header')).toHaveClass(
      'insrcl-card__header--divided'
    );
    expect(dotCard.querySelector('.insrcl-card__body')).toHaveTextContent('Dot Body');
    expect(dotCard.querySelector('.insrcl-card__footer')).toHaveClass(
      'insrcl-card__footer--align-end',
      'insrcl-card__footer--divided'
    );
  });

  it('handles interactive click, Enter/Space keyboard activation, nested interactive elements, and disabled state', () => {
    const onCardClick = vi.fn();
    const onNestedClick = vi.fn();
    const onDisabledClick = vi.fn();
    const onButtonCardClick = vi.fn();

    render(
      <>
        <Card interactive onClick={onCardClick} data-testid="clickable-card">
          <Card.Body>Interactive card</Card.Body>
          <Card.Footer>
            <button type="button" onClick={onNestedClick}>
              Nested Action
            </button>
          </Card.Footer>
        </Card>

        <Card as="button" interactive onClick={onButtonCardClick}>
          Button Card
        </Card>

        <Card interactive disabled onClick={onDisabledClick} data-testid="disabled-card">
          Disabled Card
        </Card>

        <Card as="a" href="#card-link" interactive disabled onClick={onDisabledClick}>
          Disabled Link Card
        </Card>
      </>
    );

    const clickable = screen.getByTestId('clickable-card');
    expect(clickable).toHaveAttribute('role', 'button');
    expect(clickable).toHaveAttribute('tabindex', '0');

    fireEvent.click(clickable);
    expect(onCardClick).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(clickable, { key: 'Enter' });
    expect(onCardClick).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(clickable, { key: ' ' });
    expect(onCardClick).toHaveBeenCalledTimes(3);

    const nestedButton = screen.getByRole('button', { name: 'Nested Action' });
    fireEvent.keyDown(nestedButton, { key: 'Enter' });
    expect(onCardClick).toHaveBeenCalledTimes(3);

    const buttonCard = screen.getByRole('button', { name: 'Button Card' });
    expect(buttonCard).toHaveAttribute('type', 'button');
    fireEvent.click(buttonCard);
    expect(onButtonCardClick).toHaveBeenCalledTimes(1);

    const disabledCard = screen.getByTestId('disabled-card');
    expect(disabledCard).toHaveClass('insrcl-card--disabled');
    expect(disabledCard).toHaveAttribute('aria-disabled', 'true');
    expect(disabledCard).toHaveAttribute('tabindex', '-1');
    fireEvent.click(disabledCard);
    fireEvent.keyDown(disabledCard, { key: 'Enter' });
    expect(onDisabledClick).not.toHaveBeenCalled();

    const disabledLink = screen.getByText('Disabled Link Card').closest('a')!;
    expect(disabledLink).toHaveAttribute('aria-disabled', 'true');
    expect(disabledLink).toHaveAttribute('tabindex', '-1');
    fireEvent.click(disabledLink);
    expect(onDisabledClick).not.toHaveBeenCalled();
  });
});
