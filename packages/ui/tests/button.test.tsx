import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button, ButtonGroup, IconButton, type ButtonSize, type ButtonVariant } from '../src/index';

describe('Button component', () => {
  it('renders default primary medium button with type="button" and forwards ref', () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();

    render(
      <Button ref={ref} onClick={onClick}>
        Save changes
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Save changes' });
    expect(button.tagName).toBe('BUTTON');
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('inpsrcl-button', 'inpsrcl-button--primary', 'inpsrcl-button--md');
    expect(button).not.toBeDisabled();
    expect(button).not.toHaveAttribute('aria-busy');

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports all variants, sizes, iconOnly, fullWidth, and native type override', () => {
    const variants: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'danger'];
    const sizes: ButtonSize[] = ['xs', 'sm', 'md', 'lg'];

    render(
      <>
        {variants.map((variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
        {sizes.map((size) => (
          <Button key={size} size={size}>
            {size}
          </Button>
        ))}
        <Button iconOnly fullWidth type="submit" aria-label="Submit icon">
          ✓
        </Button>
      </>
    );

    for (const variant of variants) {
      expect(screen.getByRole('button', { name: variant })).toHaveClass(
        `inpsrcl-button--${variant}`
      );
    }

    for (const size of sizes) {
      expect(screen.getByRole('button', { name: size })).toHaveClass(`inpsrcl-button--${size}`);
    }

    const submitButton = screen.getByRole('button', { name: 'Submit icon' });
    expect(submitButton).toHaveAttribute('type', 'submit');
    expect(submitButton).toHaveClass('inpsrcl-button--icon-only', 'inpsrcl-button--full-width');
  });

  it('renders leftIcon and rightIcon inside aria-hidden wrappers', () => {
    render(
      <Button
        leftIcon={<span data-testid="left-icon">+</span>}
        rightIcon={<span data-testid="right-icon">→</span>}
      >
        Continue
      </Button>
    );

    const leftSlot = screen.getByTestId('left-icon').parentElement;
    const rightSlot = screen.getByTestId('right-icon').parentElement;

    expect(leftSlot).toHaveClass('inpsrcl-button__icon', 'inpsrcl-button__icon--left');
    expect(leftSlot).toHaveAttribute('aria-hidden', 'true');
    expect(rightSlot).toHaveClass('inpsrcl-button__icon', 'inpsrcl-button__icon--right');
    expect(rightSlot).toHaveAttribute('aria-hidden', 'true');
  });

  it('handles loading state with default/custom spinner, placement, loadingText, and click blocking', () => {
    const onClick = vi.fn();

    const { rerender } = render(
      <Button
        loading
        loadingText="Saving..."
        leftIcon={<span data-testid="left-icon">+</span>}
        rightIcon={<span data-testid="right-icon">→</span>}
        onClick={onClick}
      >
        Save
      </Button>
    );

    const loadingButton = screen.getByRole('button', { name: 'Saving...' });
    expect(loadingButton).toBeDisabled();
    expect(loadingButton).toHaveAttribute('aria-busy', 'true');
    expect(loadingButton).toHaveClass('inpsrcl-button--loading');
    expect(loadingButton.querySelector('.inpsrcl-button__spinner-svg')).toBeInTheDocument();
    expect(screen.queryByTestId('left-icon')).not.toBeInTheDocument();
    expect(screen.getByTestId('right-icon')).toBeInTheDocument();

    fireEvent.click(loadingButton);
    expect(onClick).not.toHaveBeenCalled();

    rerender(
      <Button
        loading
        spinnerPlacement="end"
        spinner={<span data-testid="custom-spinner">...</span>}
        leftIcon={<span data-testid="left-icon">+</span>}
        rightIcon={<span data-testid="right-icon">→</span>}
      >
        Upload
      </Button>
    );

    const endButton = screen.getByRole('button', { name: 'Upload' });
    expect(screen.getByTestId('custom-spinner').parentElement).toHaveClass(
      'inpsrcl-button__spinner'
    );
    expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    expect(screen.queryByTestId('right-icon')).not.toBeInTheDocument();
    expect(endButton.lastElementChild).toHaveClass('inpsrcl-button__spinner');
  });

  it('handles disabled state on native buttons and polymorphic anchor elements', () => {
    const linkRef = createRef<HTMLAnchorElement>();
    const onNativeClick = vi.fn();
    const onLinkClick = vi.fn();

    render(
      <>
        <Button disabled onClick={onNativeClick}>
          Disabled Button
        </Button>
        <Button ref={linkRef} as="a" href="https://example.com" disabled onClick={onLinkClick}>
          Disabled Link
        </Button>
      </>
    );

    const nativeBtn = screen.getByRole('button', { name: 'Disabled Button' });
    expect(nativeBtn).toBeDisabled();
    fireEvent.click(nativeBtn);
    expect(onNativeClick).not.toHaveBeenCalled();

    const anchorBtn = screen.getByRole('link', { name: 'Disabled Link' });
    expect(linkRef.current).toBe(anchorBtn);
    expect(anchorBtn).not.toHaveAttribute('type');
    expect(anchorBtn).not.toHaveAttribute('disabled');
    expect(anchorBtn).toHaveAttribute('aria-disabled', 'true');
    expect(anchorBtn).toHaveAttribute('tabindex', '-1');

    const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
    anchorBtn.dispatchEvent(clickEvent);
    expect(clickEvent.defaultPrevented).toBe(true);
    expect(onLinkClick).not.toHaveBeenCalled();
  });
});

describe('IconButton component', () => {
  it('requires aria-label, renders square icon-only button, supports loading, and forwards ref', () => {
    const ref = createRef<HTMLButtonElement>();
    const anchorRef = createRef<HTMLAnchorElement>();

    // @ts-expect-error aria-label is required on IconButton
    const _missingAriaLabel = <IconButton icon={<span>×</span>} />;
    void _missingAriaLabel;

    const { rerender } = render(
      <>
        <IconButton
          ref={ref}
          aria-label="Close dialog"
          variant="ghost"
          size="sm"
          icon={<span data-testid="close-icon">×</span>}
        />
        <IconButton ref={anchorRef} as="a" href="#settings" aria-label="Open settings">
          <span data-testid="settings-icon">⚙</span>
        </IconButton>
      </>
    );

    const closeBtn = screen.getByRole('button', { name: 'Close dialog' });
    expect(ref.current).toBe(closeBtn);
    expect(closeBtn).toHaveClass(
      'inpsrcl-button',
      'inpsrcl-icon-button',
      'inpsrcl-button--icon-only',
      'inpsrcl-button--ghost',
      'inpsrcl-button--sm'
    );
    expect(screen.getByTestId('close-icon')).toBeInTheDocument();

    const settingsLink = screen.getByRole('link', { name: 'Open settings' });
    expect(anchorRef.current).toBe(settingsLink);
    expect(screen.getByTestId('settings-icon')).toBeInTheDocument();

    rerender(
      <IconButton
        ref={ref}
        aria-label="Close dialog"
        loading
        icon={<span data-testid="close-icon">×</span>}
      />
    );

    const loadingCloseBtn = screen.getByRole('button', { name: 'Close dialog' });
    expect(loadingCloseBtn).toBeDisabled();
    expect(loadingCloseBtn).toHaveAttribute('aria-busy', 'true');
    expect(loadingCloseBtn.querySelector('.inpsrcl-button__spinner-svg')).toBeInTheDocument();
    expect(screen.queryByTestId('close-icon')).not.toBeInTheDocument();
  });
});

describe('ButtonGroup component', () => {
  it('propagates variant, size, disabled defaults and supports attached & orientation styles', () => {
    const groupRef = createRef<HTMLDivElement>();

    const { rerender } = render(
      <ButtonGroup
        ref={groupRef}
        aria-label="Editor actions"
        variant="outline"
        size="sm"
        attached
        fullWidth
      >
        <Button>Bold</Button>
        <Button variant="primary">Italic</Button>
        <IconButton aria-label="Underline" icon={<span>U</span>} />
      </ButtonGroup>
    );

    const group = screen.getByRole('group', { name: 'Editor actions' });
    expect(groupRef.current).toBe(group);
    expect(group).toHaveAttribute('aria-orientation', 'horizontal');
    expect(group).toHaveClass(
      'inpsrcl-button-group',
      'inpsrcl-button-group--horizontal',
      'inpsrcl-button-group--attached',
      'inpsrcl-button-group--full-width'
    );

    const boldBtn = screen.getByRole('button', { name: 'Bold' });
    const italicBtn = screen.getByRole('button', { name: 'Italic' });
    const underlineBtn = screen.getByRole('button', { name: 'Underline' });

    expect(boldBtn).toHaveClass('inpsrcl-button--outline', 'inpsrcl-button--sm');
    expect(italicBtn).toHaveClass('inpsrcl-button--primary', 'inpsrcl-button--sm');
    expect(underlineBtn).toHaveClass('inpsrcl-button--outline', 'inpsrcl-button--sm');

    rerender(
      <ButtonGroup aria-label="Vertical actions" orientation="vertical" gap={3} disabled>
        <Button>First</Button>
        <Button disabled={false}>Second</Button>
      </ButtonGroup>
    );

    const verticalGroup = screen.getByRole('group', { name: 'Vertical actions' });
    expect(verticalGroup).toHaveAttribute('aria-orientation', 'vertical');
    expect(verticalGroup).toHaveAttribute('aria-disabled', 'true');
    expect(verticalGroup).toHaveClass('inpsrcl-button-group--vertical');
    expect(verticalGroup).not.toHaveClass('inpsrcl-button-group--attached');
    expect(verticalGroup.style.getPropertyValue('--inpsrcl-button-group-gap')).toBe(
      'var(--inpsrcl-space-3, 0.75rem)'
    );
    expect(screen.getByRole('button', { name: 'First' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Second' })).not.toBeDisabled();
  });

  it('implements roving tabindex and Arrow/Home/End keyboard navigation skipping disabled buttons', () => {
    render(
      <ButtonGroup aria-label="Horizontal toolbar">
        <Button>One</Button>
        <Button disabled>Two</Button>
        <IconButton aria-label="Three" icon={<span>3</span>} />
        <Button>Four</Button>
      </ButtonGroup>
    );

    const one = screen.getByRole('button', { name: 'One' });
    const two = screen.getByRole('button', { name: 'Two' });
    const three = screen.getByRole('button', { name: 'Three' });
    const four = screen.getByRole('button', { name: 'Four' });

    expect(one).toHaveAttribute('tabindex', '0');
    expect(two).not.toHaveAttribute('tabindex', '0');
    expect(three).toHaveAttribute('tabindex', '-1');
    expect(four).toHaveAttribute('tabindex', '-1');

    one.focus();
    expect(document.activeElement).toBe(one);

    // Skips disabled button "Two" and focuses "Three"
    fireEvent.keyDown(one, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(three);
    expect(one).toHaveAttribute('tabindex', '-1');
    expect(three).toHaveAttribute('tabindex', '0');

    // Moves to "Four"
    fireEvent.keyDown(three, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(four);
    expect(four).toHaveAttribute('tabindex', '0');

    // Wraps from "Four" to "One"
    fireEvent.keyDown(four, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(one);
    expect(one).toHaveAttribute('tabindex', '0');

    // Wraps backwards from "One" to "Four"
    fireEvent.keyDown(one, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(four);

    // Home and End jump to first and last enabled buttons
    fireEvent.keyDown(four, { key: 'Home' });
    expect(document.activeElement).toBe(one);
    fireEvent.keyDown(one, { key: 'End' });
    expect(document.activeElement).toBe(four);
  });

  it('supports vertical ArrowUp/ArrowDown navigation and loop={false}', () => {
    render(
      <ButtonGroup aria-label="Vertical nav" orientation="vertical" loop={false}>
        <Button>Top</Button>
        <Button>Middle</Button>
        <Button>Bottom</Button>
      </ButtonGroup>
    );

    const top = screen.getByRole('button', { name: 'Top' });
    const middle = screen.getByRole('button', { name: 'Middle' });
    const bottom = screen.getByRole('button', { name: 'Bottom' });

    top.focus();
    fireEvent.keyDown(top, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(top);

    fireEvent.keyDown(top, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(middle);

    fireEvent.keyDown(middle, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(bottom);

    fireEvent.keyDown(bottom, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(bottom);
  });

  it('defines token-driven press/hover micro-interactions without attached-group scale jitter and respects reduced motion', () => {
    const buttonCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/components/Button/Button.css'),
      'utf8'
    );

    expect(buttonCss).toContain('--inpsrcl-motion-duration-fast');
    expect(buttonCss).toContain('--inpsrcl-motion-easing-standard');
    expect(buttonCss).toContain('--inpsrcl-motion-offset-press-scale');
    expect(buttonCss).toContain('.inpsrcl-button-group--attached > .inpsrcl-button:active');
    expect(buttonCss).toContain('transform: none;');
    expect(buttonCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-button");
    expect(buttonCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
