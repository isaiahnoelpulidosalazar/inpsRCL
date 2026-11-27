import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button, type ButtonSize, type ButtonVariant } from '../src/index';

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
    expect(button).toHaveClass('insrcl-button', 'insrcl-button--primary', 'insrcl-button--md');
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
        `insrcl-button--${variant}`
      );
    }

    for (const size of sizes) {
      expect(screen.getByRole('button', { name: size })).toHaveClass(`insrcl-button--${size}`);
    }

    const submitButton = screen.getByRole('button', { name: 'Submit icon' });
    expect(submitButton).toHaveAttribute('type', 'submit');
    expect(submitButton).toHaveClass('insrcl-button--icon-only', 'insrcl-button--full-width');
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

    expect(leftSlot).toHaveClass('insrcl-button__icon', 'insrcl-button__icon--left');
    expect(leftSlot).toHaveAttribute('aria-hidden', 'true');
    expect(rightSlot).toHaveClass('insrcl-button__icon', 'insrcl-button__icon--right');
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
    expect(loadingButton).toHaveClass('insrcl-button--loading');
    expect(loadingButton.querySelector('.insrcl-button__spinner-svg')).toBeInTheDocument();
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
      'insrcl-button__spinner'
    );
    expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    expect(screen.queryByTestId('right-icon')).not.toBeInTheDocument();
    expect(endButton.lastElementChild).toHaveClass('insrcl-button__spinner');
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
