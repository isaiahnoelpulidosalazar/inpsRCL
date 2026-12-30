import fs from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Code, Heading, Text } from '../src/index';

describe('Heading, Text, and Code typography components', () => {
  it('renders Heading with semantic h1-h6 elements, token scales, polymorphic override, and forwarded ref', () => {
    const h1Ref = createRef<HTMLHeadingElement>();
    const customHeadingRef = createRef<HTMLParagraphElement>();

    const { rerender } = render(
      <Heading ref={h1Ref} level={1}>
        Design System Title
      </Heading>
    );

    const h1 = screen.getByRole('heading', { level: 1, name: 'Design System Title' });
    expect(h1.tagName).toBe('H1');
    expect(h1Ref.current).toBe(h1);
    expect(h1).toHaveClass('inpsrcl-heading', 'inpsrcl-heading--h1');
    expect(h1.style.fontSize).toBe('var(--inpsrcl-text-3xl, 1.875rem)');
    expect(h1.style.fontWeight).toBe('var(--inpsrcl-weight-bold, 700)');
    expect(h1.style.lineHeight).toBe('var(--inpsrcl-leading-tight, 1.25)');
    expect(h1.style.letterSpacing).toBe('var(--inpsrcl-tracking-tight, -0.025em)');

    rerender(
      <Heading
        ref={customHeadingRef}
        as="p"
        level={4}
        size="xl"
        weight="medium"
        align="center"
        truncate
        data-testid="card-title"
      >
        Truncated Card Heading
      </Heading>
    );

    const cardTitle = screen.getByTestId('card-title');
    expect(cardTitle.tagName).toBe('P');
    expect(customHeadingRef.current).toBe(cardTitle);
    expect(cardTitle).toHaveClass(
      'inpsrcl-heading',
      'inpsrcl-heading--h4',
      'inpsrcl-typography--truncate'
    );
    expect(cardTitle.style.fontSize).toBe('var(--inpsrcl-text-xl, 1.25rem)');
    expect(cardTitle.style.fontWeight).toBe('var(--inpsrcl-weight-medium, 500)');
    expect(cardTitle.style.textAlign).toBe('center');
    expect(cardTitle.style.overflow).toBe('hidden');
    expect(cardTitle.style.textOverflow).toBe('ellipsis');
    expect(cardTitle.style.whiteSpace).toBe('nowrap');
  });

  it('renders Text with semantic tags, size/weight tokens, muted state, decorations, and lineClamp', () => {
    const pRef = createRef<HTMLParagraphElement>();
    const labelRef = createRef<HTMLLabelElement>();

    const { rerender } = render(
      <Text ref={pRef} muted size="sm" weight="medium" lineHeight="relaxed" mb={2}>
        Helper description text
      </Text>
    );

    const paragraph = screen.getByText('Helper description text');
    expect(paragraph.tagName).toBe('P');
    expect(pRef.current).toBe(paragraph);
    expect(paragraph).toHaveClass('inpsrcl-text', 'inpsrcl-text--muted');
    expect(paragraph.style.color).toBe('var(--inpsrcl-color-muted, #475569)');
    expect(paragraph.style.fontSize).toBe('var(--inpsrcl-text-sm, 0.875rem)');
    expect(paragraph.style.fontWeight).toBe('var(--inpsrcl-weight-medium, 500)');
    expect(paragraph.style.lineHeight).toBe('var(--inpsrcl-leading-relaxed, 1.625)');
    expect(paragraph.style.marginBottom).toBe('var(--inpsrcl-space-2, 0.5rem)');

    rerender(
      <Text
        ref={labelRef}
        as="label"
        htmlFor="username"
        italic
        underline
        transform="uppercase"
        letterSpacing="wide"
        lineClamp={3}
        data-testid="clamped-label"
      >
        Username Field
      </Text>
    );

    const label = screen.getByTestId('clamped-label');
    expect(label.tagName).toBe('LABEL');
    expect(labelRef.current).toBe(label);
    expect(label).toHaveAttribute('for', 'username');
    expect(label).toHaveClass('inpsrcl-text', 'inpsrcl-typography--clamp');
    expect(label.style.fontStyle).toBe('italic');
    expect(label.style.textDecoration).toBe('underline');
    expect(label.style.textTransform).toBe('uppercase');
    expect(label.style.letterSpacing).toBe('var(--inpsrcl-tracking-wide, 0.05em)');
    expect(label.style.getPropertyValue('--inpsrcl-line-clamp')).toBe('3');
    expect(label.style.overflow).toBe('hidden');
  });

  it('renders Code inline and as a preformatted block with monospace tokens and variants', () => {
    const inlineRef = createRef<HTMLElement>();
    const blockRef = createRef<HTMLPreElement>();

    const { rerender } = render(
      <Code ref={inlineRef} data-testid="inline-code">
        npm install inpsrcl
      </Code>
    );

    const inlineCode = screen.getByTestId('inline-code');
    expect(inlineCode.tagName).toBe('CODE');
    expect(inlineRef.current).toBe(inlineCode);
    expect(inlineCode).toHaveClass('inpsrcl-code', 'inpsrcl-code--inline', 'inpsrcl-code--subtle');
    expect(inlineCode.style.fontFamily).toContain('var(--inpsrcl-font-mono');
    expect(inlineCode.style.fontSize).toBe('var(--inpsrcl-text-sm, 0.875rem)');
    expect(inlineCode.style.backgroundColor).toBe('var(--inpsrcl-color-bg-subtle, #f1f5f9)');

    rerender(
      <Code ref={blockRef} block variant="outline" size="xs" data-testid="block-code">
        {"import { Heading } from 'inpsrcl';"}
      </Code>
    );

    const blockPre = screen.getByTestId('block-code');
    expect(blockPre.tagName).toBe('PRE');
    expect(blockRef.current).toBe(blockPre);
    expect(blockPre).toHaveClass('inpsrcl-code', 'inpsrcl-code--block', 'inpsrcl-code--outline');
    expect(blockPre.style.fontSize).toBe('var(--inpsrcl-text-xs, 0.75rem)');
    expect(blockPre.style.backgroundColor).toBe('transparent');
    expect(blockPre.style.border).toBe('1px solid var(--inpsrcl-color-border-strong, #cbd5e1)');
    expect(blockPre.querySelector('code')?.textContent).toBe("import { Heading } from 'inpsrcl';");
  });

  it('keeps static typography calm without animations or transitions while supporting focus-visible interactive links', () => {
    const typographyCss = fs
      .readFileSync(
        path.resolve(import.meta.dirname, '../src/components/Typography/Typography.css'),
        'utf8'
      )
      .replace(/\s+/g, ' ');

    expect(typographyCss).not.toContain('transition:');
    expect(typographyCss).not.toContain('animation:');
    expect(typographyCss).not.toContain('@keyframes');
    expect(typographyCss).toContain('a.inpsrcl-text:focus-visible');
    expect(typographyCss).toContain('a.inpsrcl-heading:focus-visible');
    expect(typographyCss).toContain('a.inpsrcl-code:focus-visible');

    render(
      <Text as="a" href="#docs-api">
        API Reference
      </Text>
    );
    expect(screen.getByRole('link', { name: 'API Reference' })).toHaveClass('inpsrcl-text');
  });
});
