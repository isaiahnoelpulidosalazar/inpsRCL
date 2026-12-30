import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ThemeProvider,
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
      'inpsrcl-card',
      'inpsrcl-card--elevated',
      'inpsrcl-card--elevation-sm',
      'inpsrcl-card--padding-md',
      'inpsrcl-card--radius-lg'
    );
    expect(card).not.toHaveClass('inpsrcl-card--interactive', 'inpsrcl-card--selected');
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

    expect(screen.getByTestId('variant-elevated')).toHaveClass('inpsrcl-card--elevation-sm');
    expect(screen.getByTestId('variant-outlined')).toHaveClass(
      'inpsrcl-card--outlined',
      'inpsrcl-card--elevation-none'
    );
    expect(screen.getByTestId('variant-filled')).toHaveClass(
      'inpsrcl-card--filled',
      'inpsrcl-card--elevation-none'
    );
    expect(screen.getByTestId('variant-ghost')).toHaveClass(
      'inpsrcl-card--ghost',
      'inpsrcl-card--elevation-none'
    );

    for (const elevation of elevations) {
      expect(screen.getByTestId(`elevation-${elevation}`)).toHaveClass(
        `inpsrcl-card--elevation-${elevation}`
      );
    }

    for (const padding of paddings) {
      expect(screen.getByTestId(`padding-${padding}`)).toHaveClass(
        `inpsrcl-card--padding-${padding}`
      );
    }

    const custom = screen.getByTestId('custom-card');
    expect(custom.tagName).toBe('ARTICLE');
    expect(custom).toHaveClass(
      'inpsrcl-card--outlined',
      'inpsrcl-card--elevation-md',
      'inpsrcl-card--radius-xl',
      'inpsrcl-card--full-width',
      'inpsrcl-card--selected',
      'inpsrcl-card--interactive'
    );
    expect(custom.style.getPropertyValue('--inpsrcl-card-hover-shadow')).toBe(
      'var(--inpsrcl-shadow-xl)'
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
    expect(headerRef.current).toHaveClass('inpsrcl-card__header', 'inpsrcl-card__header--divided');
    expect(screen.getByText('Project Summary')).toHaveClass('inpsrcl-card__title');
    expect(screen.getByText('Updated 5 minutes ago')).toHaveClass('inpsrcl-card__subtitle');
    expect(screen.getByRole('button', { name: 'Edit' }).parentElement).toHaveClass(
      'inpsrcl-card__header-action'
    );

    expect(bodyRef.current).toHaveClass('inpsrcl-card__body', 'inpsrcl-card__section--padding-sm');
    expect(bodyRef.current).toHaveTextContent('Main body content');

    expect(footerRef.current?.tagName).toBe('FOOTER');
    expect(footerRef.current).toHaveClass(
      'inpsrcl-card__footer',
      'inpsrcl-card__footer--divided',
      'inpsrcl-card__footer--align-between',
      'inpsrcl-card__footer--gap-md'
    );
    expect(footerRef.current).not.toHaveClass('inpsrcl-card__footer--wrap');

    const dotCard = screen.getByTestId('dot-card');
    expect(dotCard.querySelector('.inpsrcl-card__header')).toHaveClass(
      'inpsrcl-card__header--divided'
    );
    expect(dotCard.querySelector('.inpsrcl-card__body')).toHaveTextContent('Dot Body');
    expect(dotCard.querySelector('.inpsrcl-card__footer')).toHaveClass(
      'inpsrcl-card__footer--align-end',
      'inpsrcl-card__footer--divided'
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
    expect(disabledCard).toHaveClass('inpsrcl-card--disabled');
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

  it('supports interactive CardHeader, CardBody, and CardFooter subcomponents while keeping static sections calm', () => {
    const onHeaderClick = vi.fn();
    const onNestedActionClick = vi.fn();
    const onBodyClick = vi.fn();
    const onFooterClick = vi.fn();
    const onDisabledFooterClick = vi.fn();

    render(
      <ThemeProvider reducedMotion="reduce">
        <Card data-testid="static-container">
          <Card.Header title="Static Header" />
          <Card.Body>Static Body</Card.Body>
          <Card.Footer>Static Footer</Card.Footer>
        </Card>

        <Card divided data-testid="mixed-interactive-card">
          <Card.Header
            title="Expandable Header"
            onClick={onHeaderClick}
            action={
              <button type="button" onClick={onNestedActionClick}>
                Settings
              </button>
            }
            data-testid="interactive-header"
          />
          <Card.Body as="button" onClick={onBodyClick} data-testid="interactive-body">
            Clickable Body
          </Card.Body>
          <Card.Footer as="a" href="#view-all" onClick={onFooterClick} data-testid="link-footer">
            View details
          </Card.Footer>
          <Card.Footer
            interactive
            disabled
            onClick={onDisabledFooterClick}
            data-testid="disabled-footer"
          >
            Locked Footer
          </Card.Footer>
        </Card>

        <Card as="a" href="#card-route" data-testid="anchor-card">
          Anchor Card
        </Card>
      </ThemeProvider>
    );

    const staticContainer = screen.getByTestId('static-container');
    expect(staticContainer).not.toHaveClass('inpsrcl-card--interactive');
    expect(staticContainer.querySelector('.inpsrcl-card__section--interactive')).toBeNull();

    const header = screen.getByTestId('interactive-header');
    expect(header).toHaveClass('inpsrcl-card__header', 'inpsrcl-card__section--interactive');
    expect(header).toHaveAttribute('role', 'button');
    expect(header).toHaveAttribute('tabindex', '0');

    fireEvent.click(header);
    fireEvent.keyDown(header, { key: 'Enter' });
    fireEvent.keyDown(header, { key: ' ' });
    expect(onHeaderClick).toHaveBeenCalledTimes(3);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Settings' }), { key: 'Enter' });
    expect(onHeaderClick).toHaveBeenCalledTimes(3);

    const bodyButton = screen.getByTestId('interactive-body');
    expect(bodyButton.tagName).toBe('BUTTON');
    expect(bodyButton).toHaveAttribute('type', 'button');
    expect(bodyButton).toHaveClass('inpsrcl-card__body', 'inpsrcl-card__section--interactive');
    fireEvent.click(bodyButton);
    expect(onBodyClick).toHaveBeenCalledTimes(1);

    const linkFooter = screen.getByTestId('link-footer');
    expect(linkFooter.tagName).toBe('A');
    expect(linkFooter).toHaveClass('inpsrcl-card__footer', 'inpsrcl-card__section--interactive');
    fireEvent.click(linkFooter);
    expect(onFooterClick).toHaveBeenCalledTimes(1);

    const disabledFooter = screen.getByTestId('disabled-footer');
    expect(disabledFooter).toHaveClass(
      'inpsrcl-card__section--interactive',
      'inpsrcl-card__section--disabled'
    );
    expect(disabledFooter).toHaveAttribute('aria-disabled', 'true');
    expect(disabledFooter).toHaveAttribute('tabindex', '-1');
    fireEvent.click(disabledFooter);
    expect(onDisabledFooterClick).not.toHaveBeenCalled();

    const anchorCard = screen.getByTestId('anchor-card');
    expect(anchorCard).toHaveClass('inpsrcl-card', 'inpsrcl-card--interactive');
    expect(anchorCard.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();
  });

  it('defines token-driven transitions only on interactive Card surfaces and supports reduced-motion safeguards', () => {
    const cardCss = fs
      .readFileSync(path.resolve(import.meta.dirname, '../src/components/Card/Card.css'), 'utf8')
      .replace(/\s+/g, ' ');

    const baseCardRuleMatch = cardCss.match(/\.inpsrcl-card \{([^}]+)\}/);
    expect(baseCardRuleMatch?.[1]).not.toContain('transition:');

    expect(cardCss).toContain('--inpsrcl-motion-duration-normal');
    expect(cardCss).toContain('--inpsrcl-motion-duration-fast');
    expect(cardCss).toContain('--inpsrcl-motion-easing-standard');
    expect(cardCss).toContain('.inpsrcl-card--interactive');
    expect(cardCss).toContain('.inpsrcl-card__section--interactive');
    expect(cardCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-card--interactive");
    expect(cardCss).toContain(
      "[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-card__section--interactive"
    );
    expect(cardCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
