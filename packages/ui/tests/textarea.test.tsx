import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import {
  FormField,
  Textarea,
  ThemeProvider,
  type TextareaResize,
  type TextareaSize,
  type TextareaVariant,
} from '../src/index';

describe('Textarea component', () => {
  it('renders sizes, variants, resize modes, invalid state, and forwards ref to textarea', () => {
    const textareaRef = createRef<HTMLTextAreaElement>();
    const sizes: TextareaSize[] = ['sm', 'md', 'lg'];
    const variants: TextareaVariant[] = ['outline', 'filled'];
    const resizes: TextareaResize[] = ['none', 'vertical', 'horizontal', 'both'];

    render(
      <>
        <Textarea
          ref={textareaRef}
          aria-label="Bio"
          placeholder="Tell us about yourself"
          rows={4}
          invalid
          fullWidth={false}
          textareaClassName="custom-textarea-el"
        />
        {sizes.map((size) => (
          <Textarea key={size} aria-label={`size-${size}`} size={size} />
        ))}
        {variants.map((variant) => (
          <Textarea key={variant} aria-label={`variant-${variant}`} variant={variant} />
        ))}
        {resizes.map((resize) => (
          <Textarea key={resize} aria-label={`resize-${resize}`} resize={resize} />
        ))}
      </>
    );

    const textarea = screen.getByLabelText('Bio');
    expect(textareaRef.current).toBe(textarea);
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('rows', '4');
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveClass(
      'inpsrcl-textarea',
      'inpsrcl-textarea--resize-vertical',
      'custom-textarea-el'
    );

    const group = textarea.closest('.inpsrcl-textarea-group');
    expect(group).toHaveClass(
      'inpsrcl-textarea-group--md',
      'inpsrcl-textarea-group--outline',
      'inpsrcl-textarea-group--invalid'
    );
    expect(group).not.toHaveClass('inpsrcl-textarea-group--full-width');

    for (const size of sizes) {
      expect(screen.getByLabelText(`size-${size}`).closest('.inpsrcl-textarea-group')).toHaveClass(
        `inpsrcl-textarea-group--${size}`
      );
    }
    for (const variant of variants) {
      expect(
        screen.getByLabelText(`variant-${variant}`).closest('.inpsrcl-textarea-group')
      ).toHaveClass(`inpsrcl-textarea-group--${variant}`);
    }
    for (const resize of resizes) {
      expect(screen.getByLabelText(`resize-${resize}`)).toHaveClass(
        `inpsrcl-textarea--resize-${resize}`
      );
    }
  });

  it('displays maxLength character counter, custom formatCount, limit styling, and aria-describedby', () => {
    const { rerender } = render(
      <Textarea id="notes-area" aria-label="Release notes" maxLength={10} defaultValue="Initial" />
    );

    const textarea = screen.getByLabelText('Release notes');
    expect(textarea).toHaveAttribute('aria-describedby', 'notes-area-count');
    const counter = screen.getByText('7 / 10');
    expect(counter).toHaveAttribute('id', 'notes-area-count');
    expect(counter).not.toHaveClass('inpsrcl-textarea__count--limit');

    fireEvent.change(textarea, { target: { value: '0123456789' } });
    const limitCounter = screen.getByText('10 / 10');
    expect(limitCounter).toHaveClass('inpsrcl-textarea__count--limit');

    rerender(
      <Textarea
        id="notes-area"
        aria-label="Release notes"
        maxLength={20}
        value="Hello"
        readOnly
        formatCount={(count, max) => `${(max ?? 0) - count} left`}
      />
    );
    expect(screen.getByText('15 left')).toBeInTheDocument();

    rerender(
      <Textarea
        id="notes-area"
        aria-label="Release notes"
        maxLength={20}
        showCount={false}
        defaultValue="Hidden"
      />
    );
    expect(screen.queryByText(/\/ 20/)).not.toBeInTheDocument();
  });

  it('adjusts height when autoResize is enabled and resets height when disabled', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { rerender } = render(
      <Textarea
        ref={ref}
        aria-label="Auto resize notes"
        autoResize
        maxHeight={240}
        value="Line 1"
        readOnly
      />
    );

    const textarea = ref.current!;
    expect(textarea).toHaveClass('inpsrcl-textarea--resize-none');
    expect(textarea.style.maxHeight).toBe('240px');
    expect(textarea.style.overflowY).toBe('auto');

    let mockedScrollHeight = 96;
    Object.defineProperty(textarea, 'scrollHeight', {
      configurable: true,
      get: () => mockedScrollHeight,
    });

    rerender(
      <Textarea
        ref={ref}
        aria-label="Auto resize notes"
        autoResize
        value={'Line 1\nLine 2\nLine 3'}
        readOnly
      />
    );
    expect(textarea.style.height).toBe('96px');
    expect(textarea.style.overflowY).toBe('hidden');

    mockedScrollHeight = 144;
    rerender(
      <Textarea
        ref={ref}
        aria-label="Auto resize notes"
        autoResize
        value={'Line 1\nLine 2\nLine 3\nLine 4\nLine 5'}
        readOnly
      />
    );
    expect(textarea.style.height).toBe('144px');

    rerender(
      <Textarea
        ref={ref}
        aria-label="Auto resize notes"
        autoResize={false}
        value={'Line 1\nLine 2'}
        readOnly
      />
    );
    expect(textarea).toHaveClass('inpsrcl-textarea--resize-vertical');
    expect(textarea.style.height).toBe('');
  });

  it('integrates with FormField combining error, hint, and counter IDs in aria-describedby', () => {
    render(
      <FormField
        id="comment-field"
        label="Comment"
        hint="Markdown supported."
        error="Comment is required."
        size="sm"
        required
      >
        <Textarea maxLength={100} />
      </FormField>
    );

    const textarea = screen.getByLabelText(/Comment/);
    expect(textarea).toHaveAttribute('id', 'comment-field');
    expect(textarea).toHaveAttribute(
      'aria-describedby',
      'comment-field-error comment-field-hint comment-field-count'
    );
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('aria-required', 'true');
    expect(textarea.closest('.inpsrcl-textarea-group')).toHaveClass(
      'inpsrcl-textarea-group--sm',
      'inpsrcl-textarea-group--invalid'
    );
  });

  it('defines token-driven focus transitions without height lag and supports reduced-motion safeguards in Textarea.css', () => {
    render(
      <ThemeProvider mode="dark" reducedMotion="reduce">
        <Textarea aria-label="Reduced textarea" invalid maxLength={40} defaultValue="note" />
      </ThemeProvider>
    );

    const textarea = screen.getByLabelText('Reduced textarea');
    expect(textarea.closest('[data-inpsrcl-reduced-motion="reduce"]')).not.toBeNull();

    const textareaCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/Textarea/Textarea.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    const textareaRule = textareaCss.match(/\.inpsrcl-textarea \{([^}]+)\}/)?.[1] ?? '';
    const transitionProperty = textareaRule.match(/transition-property:\s*([^;]+);/)?.[1] ?? '';
    expect(transitionProperty).toContain('border-color');
    expect(transitionProperty).toContain('box-shadow');
    expect(transitionProperty).toContain('background-color');
    expect(transitionProperty).not.toContain('height');
    expect(textareaRule).toContain('--inpsrcl-motion-duration-fast');
    expect(textareaRule).toContain('--inpsrcl-motion-easing-standard');
    expect(textareaCss).toContain("[data-inpsrcl-theme='dark'] .inpsrcl-textarea-group--invalid");
    expect(textareaCss).toContain("[data-inpsrcl-reduced-motion='reduce'] .inpsrcl-textarea");
    expect(textareaCss).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
