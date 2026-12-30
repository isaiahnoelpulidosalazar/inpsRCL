import fs from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  ThemeProvider,
  darkColors,
  darkShadows,
  generateThemeStylesheet,
  lightColors,
  lightShadows,
  lightTokens,
  mergeThemeTokens,
  motionTokens,
  radiiTokens,
  reducedMotionTokens,
  spacingTokens,
  typographyTokens,
  useReducedMotion,
  useTheme,
  zIndexTokens,
} from '../src/index';

function ThemeConsumer() {
  const {
    mode,
    resolvedMode,
    setMode,
    toggleMode,
    reducedMotion,
    prefersReducedMotion,
    tokens,
    cssVariables,
    stylesheet,
  } = useTheme();
  const hookReducedMotion = useReducedMotion();

  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="resolved-mode">{resolvedMode}</span>
      <span data-testid="reduced-motion">{reducedMotion}</span>
      <span data-testid="prefers-reduced-motion">{String(prefersReducedMotion)}</span>
      <span data-testid="hook-reduced-motion">{String(hookReducedMotion)}</span>
      <span data-testid="bg">{tokens.colors.bg}</span>
      <span data-testid="accent">{tokens.colors.accent}</span>
      <span data-testid="radius-md">{tokens.radii.md}</span>
      <span data-testid="shadow-sm">{tokens.shadows.sm}</span>
      <span data-testid="font-sans">{tokens.typography.fontFamily.sans}</span>
      <span data-testid="z-modal">{tokens.zIndices.modal}</span>
      <span data-testid="space-4">{tokens.spacing['4']}</span>
      <span data-testid="motion-fast">{tokens.motion.duration.fast}</span>
      <span data-testid="motion-offset-sm">{tokens.motion.offset.sm}</span>
      <span data-testid="accent-var">{cssVariables['--inpsrcl-color-accent']}</span>
      <span data-testid="radius-var">{cssVariables['--inpsrcl-radius-md']}</span>
      <span data-testid="motion-fast-var">{cssVariables['--inpsrcl-motion-duration-fast']}</span>
      <span data-testid="stylesheet-snippet">{stylesheet.slice(0, 60)}</span>
      <button type="button" onClick={toggleMode}>
        Toggle theme
      </button>
      <button type="button" onClick={() => setMode('dark')}>
        Set dark
      </button>
      <button type="button" onClick={() => setMode('light')}>
        Set light
      </button>
    </div>
  );
}

describe('ThemeProvider, useTheme, and CSS variable injection', () => {
  it('throws when useTheme is called outside ThemeProvider', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useTheme())).toThrow(
      'useTheme must be used within a ThemeProvider'
    );
    consoleErrorSpy.mockRestore();
  });

  it('provides full default light theme tokens and injects --inpsrcl-* CSS variables on container', () => {
    const { container } = render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveAttribute('data-inpsrcl-theme', 'light');
    expect(wrapper).toHaveAttribute('data-inpsrcl-reduced-motion', 'no-preference');
    expect(wrapper.style.getPropertyValue('--inpsrcl-color-bg')).toBe(lightColors.bg);
    expect(wrapper.style.getPropertyValue('--inpsrcl-color-accent')).toBe(lightColors.accent);
    expect(wrapper.style.getPropertyValue('--inpsrcl-radius-md')).toBe(radiiTokens.md);
    expect(wrapper.style.getPropertyValue('--inpsrcl-space-4')).toBe(spacingTokens['4']);
    expect(wrapper.style.getPropertyValue('--inpsrcl-z-modal')).toBe(String(zIndexTokens.modal));
    expect(wrapper.style.getPropertyValue('--inpsrcl-motion-duration-fast')).toBe(
      motionTokens.duration.fast
    );
    expect(wrapper.style.getPropertyValue('--inpsrcl-motion-easing-standard')).toBe(
      motionTokens.easing.standard
    );

    expect(screen.getByTestId('mode')).toHaveTextContent('light');
    expect(screen.getByTestId('resolved-mode')).toHaveTextContent('light');
    expect(screen.getByTestId('reduced-motion')).toHaveTextContent('system');
    expect(screen.getByTestId('prefers-reduced-motion')).toHaveTextContent('false');
    expect(screen.getByTestId('hook-reduced-motion')).toHaveTextContent('false');
    expect(screen.getByTestId('bg')).toHaveTextContent(lightColors.bg);
    expect(screen.getByTestId('accent')).toHaveTextContent(lightColors.accent);
    expect(screen.getByTestId('radius-md')).toHaveTextContent(radiiTokens.md);
    expect(screen.getByTestId('shadow-sm')).toHaveTextContent(lightShadows.sm);
    expect(screen.getByTestId('font-sans')).toHaveTextContent(typographyTokens.fontFamily.sans);
    expect(screen.getByTestId('z-modal')).toHaveTextContent(String(zIndexTokens.modal));
    expect(screen.getByTestId('space-4')).toHaveTextContent(spacingTokens['4']);
    expect(screen.getByTestId('motion-fast')).toHaveTextContent(motionTokens.duration.fast);
    expect(screen.getByTestId('motion-offset-sm')).toHaveTextContent(motionTokens.offset.sm);
    expect(screen.getByTestId('accent-var')).toHaveTextContent(lightColors.accent);
    expect(screen.getByTestId('motion-fast-var')).toHaveTextContent(motionTokens.duration.fast);
  });

  it('toggles back and forth between light and dark modes in uncontrolled mode', () => {
    const { container } = render(
      <ThemeProvider defaultMode="light">
        <ThemeConsumer />
      </ThemeProvider>
    );

    const wrapper = container.firstElementChild as HTMLElement;
    const toggleBtn = screen.getByRole('button', { name: 'Toggle theme' });

    fireEvent.click(toggleBtn);
    expect(wrapper).toHaveAttribute('data-inpsrcl-theme', 'dark');
    expect(wrapper.style.getPropertyValue('--inpsrcl-color-bg')).toBe(darkColors.bg);
    expect(screen.getByTestId('resolved-mode')).toHaveTextContent('dark');
    expect(screen.getByTestId('bg')).toHaveTextContent(darkColors.bg);
    expect(screen.getByTestId('shadow-sm')).toHaveTextContent(darkShadows.sm);

    fireEvent.click(toggleBtn);
    expect(wrapper).toHaveAttribute('data-inpsrcl-theme', 'light');
    expect(wrapper.style.getPropertyValue('--inpsrcl-color-bg')).toBe(lightColors.bg);
    expect(screen.getByTestId('resolved-mode')).toHaveTextContent('light');
    expect(screen.getByTestId('shadow-sm')).toHaveTextContent(lightShadows.sm);
  });

  it('supports controlled mode with onModeChange callback', () => {
    const handleModeChange = vi.fn();
    const { rerender } = render(
      <ThemeProvider mode="light" onModeChange={handleModeChange}>
        <ThemeConsumer />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Set dark' }));
    expect(handleModeChange).toHaveBeenCalledWith('dark');
    expect(screen.getByTestId('resolved-mode')).toHaveTextContent('light');

    rerender(
      <ThemeProvider mode="dark" onModeChange={handleModeChange}>
        <ThemeConsumer />
      </ThemeProvider>
    );
    expect(screen.getByTestId('resolved-mode')).toHaveTextContent('dark');
    expect(screen.getByTestId('bg')).toHaveTextContent(darkColors.bg);
  });

  it('resolves system mode via matchMedia and updates when OS preference changes', () => {
    const listeners: Array<(event: MediaQueryListEvent) => void> = [];
    const originalMatchMedia = window.matchMedia;

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.push(listener);
      },
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        const idx = listeners.indexOf(listener);
        if (idx >= 0) listeners.splice(idx, 1);
      },
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      const { container } = render(
        <ThemeProvider defaultMode="system">
          <ThemeConsumer />
        </ThemeProvider>
      );

      const wrapper = container.firstElementChild as HTMLElement;
      expect(screen.getByTestId('mode')).toHaveTextContent('system');
      expect(screen.getByTestId('resolved-mode')).toHaveTextContent('dark');
      expect(wrapper).toHaveAttribute('data-inpsrcl-theme', 'dark');

      act(() => {
        for (const listener of listeners) {
          listener({ matches: false } as MediaQueryListEvent);
        }
      });

      expect(screen.getByTestId('resolved-mode')).toHaveTextContent('light');
      expect(wrapper).toHaveAttribute('data-inpsrcl-theme', 'light');
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('applies custom token overrides including motion tokens without mutating defaults', () => {
    const { container } = render(
      <ThemeProvider
        defaultMode="light"
        tokens={{
          colors: { accent: '#1d4ed8', accentHover: '#1e40af' },
          radii: { md: '0.875rem' },
          typography: { fontFamily: { sans: '"Inter", sans-serif' } },
          motion: {
            duration: { fast: '90ms' },
            offset: { sm: '4px' },
          },
        }}
      >
        <ThemeConsumer />
      </ThemeProvider>
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(screen.getByTestId('accent')).toHaveTextContent('#1d4ed8');
    expect(screen.getByTestId('radius-md')).toHaveTextContent('0.875rem');
    expect(screen.getByTestId('font-sans')).toHaveTextContent('"Inter", sans-serif');
    expect(screen.getByTestId('bg')).toHaveTextContent(lightColors.bg);
    expect(screen.getByTestId('motion-fast')).toHaveTextContent('90ms');
    expect(screen.getByTestId('motion-offset-sm')).toHaveTextContent('4px');

    expect(wrapper.style.getPropertyValue('--inpsrcl-color-accent')).toBe('#1d4ed8');
    expect(wrapper.style.getPropertyValue('--inpsrcl-radius-md')).toBe('0.875rem');
    expect(wrapper.style.getPropertyValue('--inpsrcl-font-sans')).toBe('"Inter", sans-serif');
    expect(wrapper.style.getPropertyValue('--inpsrcl-motion-duration-fast')).toBe('90ms');
    expect(wrapper.style.getPropertyValue('--inpsrcl-motion-offset-sm')).toBe('4px');
    expect(lightTokens.colors.accent).toBe(lightColors.accent);
    expect(lightTokens.motion.duration.fast).toBe(motionTokens.duration.fast);

    const merged = mergeThemeTokens(lightTokens, {
      colors: { accent: '#be123c' },
      shadows: { md: '0 8px 20px rgba(0, 0, 0, 0.2)' },
      motion: {
        duration: { moderate: '200ms' },
        easing: { standard: 'cubic-bezier(0.25, 0.1, 0.25, 1)' },
      },
    });
    expect(merged.colors.accent).toBe('#be123c');
    expect(merged.shadows.md).toBe('0 8px 20px rgba(0, 0, 0, 0.2)');
    expect(merged.motion.duration.moderate).toBe('200ms');
    expect(merged.motion.easing.standard).toBe('cubic-bezier(0.25, 0.1, 0.25, 1)');
    expect(lightTokens.colors.accent).toBe(lightColors.accent);
    expect(lightTokens.motion.duration.moderate).toBe(motionTokens.duration.moderate);
  });

  it('supports reducedMotion modes and collapses motion tokens when reduced motion is active', () => {
    const { container, rerender } = render(
      <ThemeProvider
        reducedMotion="reduce"
        tokens={{
          motion: {
            duration: { fast: '100ms' },
            offset: { sm: '8px' },
          },
        }}
      >
        <ThemeConsumer />
      </ThemeProvider>
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
    expect(screen.getByTestId('reduced-motion')).toHaveTextContent('reduce');
    expect(screen.getByTestId('prefers-reduced-motion')).toHaveTextContent('true');
    expect(screen.getByTestId('hook-reduced-motion')).toHaveTextContent('true');
    expect(screen.getByTestId('motion-fast')).toHaveTextContent(reducedMotionTokens.duration.fast);
    expect(screen.getByTestId('motion-offset-sm')).toHaveTextContent(reducedMotionTokens.offset.sm);
    expect(wrapper.style.getPropertyValue('--inpsrcl-motion-duration-fast')).toBe('0ms');
    expect(wrapper.style.getPropertyValue('--inpsrcl-motion-offset-sm')).toBe('0px');
    expect(wrapper.style.getPropertyValue('--inpsrcl-motion-offset-enter-scale')).toBe('1');

    rerender(
      <ThemeProvider
        reducedMotion="no-preference"
        tokens={{
          motion: {
            duration: { fast: '100ms' },
            offset: { sm: '8px' },
          },
        }}
      >
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(wrapper).toHaveAttribute('data-inpsrcl-reduced-motion', 'no-preference');
    expect(screen.getByTestId('prefers-reduced-motion')).toHaveTextContent('false');
    expect(screen.getByTestId('hook-reduced-motion')).toHaveTextContent('false');
    expect(screen.getByTestId('motion-fast')).toHaveTextContent('100ms');
    expect(screen.getByTestId('motion-offset-sm')).toHaveTextContent('8px');
  });

  it('tracks prefers-reduced-motion via matchMedia in ThemeProvider and standalone useReducedMotion', () => {
    const listenersByQuery = new Map<string, Array<(event: MediaQueryListEvent) => void>>();
    const matchesByQuery = new Map<string, boolean>([
      ['(prefers-color-scheme: dark)', false],
      ['(prefers-reduced-motion: reduce)', true],
    ]);
    const originalMatchMedia = window.matchMedia;

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      get matches() {
        return matchesByQuery.get(query) ?? false;
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        const list = listenersByQuery.get(query) ?? [];
        list.push(listener);
        listenersByQuery.set(query, list);
      },
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        const list = listenersByQuery.get(query) ?? [];
        const idx = list.indexOf(listener);
        if (idx >= 0) list.splice(idx, 1);
      },
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      const standalone = renderHook(() => useReducedMotion());
      expect(standalone.result.current).toBe(true);

      const { container } = render(
        <ThemeProvider>
          <ThemeConsumer />
        </ThemeProvider>
      );

      const wrapper = container.firstElementChild as HTMLElement;
      expect(wrapper).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
      expect(screen.getByTestId('prefers-reduced-motion')).toHaveTextContent('true');

      act(() => {
        matchesByQuery.set('(prefers-reduced-motion: reduce)', false);
        for (const listener of listenersByQuery.get('(prefers-reduced-motion: reduce)') ?? []) {
          listener({ matches: false } as MediaQueryListEvent);
        }
      });

      expect(standalone.result.current).toBe(false);
      expect(wrapper).toHaveAttribute('data-inpsrcl-reduced-motion', 'no-preference');
      expect(screen.getByTestId('prefers-reduced-motion')).toHaveTextContent('false');
      expect(screen.getByTestId('motion-fast')).toHaveTextContent(motionTokens.duration.fast);

      standalone.unmount();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('isolates nested ThemeProvider instances and supports custom CSS variable prefixes', () => {
    const { container } = render(
      <ThemeProvider defaultMode="light">
        <div data-testid="outer">
          <ThemeConsumer />
          <ThemeProvider defaultMode="dark" prefix="ui" reducedMotion="reduce">
            <div data-testid="inner">
              <ThemeConsumer />
            </div>
          </ThemeProvider>
        </div>
      </ThemeProvider>
    );

    const outerProviderEl = container.firstElementChild as HTMLElement;
    const innerWrapper = screen.getByTestId('inner').parentElement as HTMLElement;

    expect(outerProviderEl).toHaveAttribute('data-inpsrcl-theme', 'light');
    expect(outerProviderEl).toHaveAttribute('data-inpsrcl-reduced-motion', 'no-preference');
    expect(outerProviderEl.style.getPropertyValue('--inpsrcl-color-bg')).toBe(lightColors.bg);

    expect(innerWrapper).toHaveAttribute('data-inpsrcl-theme', 'dark');
    expect(innerWrapper).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
    expect(innerWrapper.style.getPropertyValue('--ui-color-bg')).toBe(darkColors.bg);
    expect(innerWrapper.style.getPropertyValue('--ui-motion-duration-fast')).toBe('0ms');
  });

  it('generates CSS custom property stylesheets with configurable selector, prefix, and reduced-motion rules', () => {
    const inpsrclCss = generateThemeStylesheet(lightTokens);
    expect(inpsrclCss.startsWith(':root {')).toBe(true);
    expect(inpsrclCss).toContain(`--inpsrcl-color-bg: ${lightColors.bg};`);
    expect(inpsrclCss).toContain(`--inpsrcl-motion-duration-fast: ${motionTokens.duration.fast};`);
    expect(inpsrclCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(inpsrclCss).toContain('--inpsrcl-motion-duration-fast: 0ms;');

    const uiCss = generateThemeStylesheet(lightTokens, {
      selector: '[data-theme="light"]',
      prefix: 'ui',
    });
    expect(uiCss.startsWith('[data-theme="light"] {')).toBe(true);
    expect(uiCss).toContain(`--ui-color-bg: ${lightColors.bg};`);
    expect(uiCss).toContain('--ui-motion-duration-fast: 0ms;');

    const withoutReducedMotion = generateThemeStylesheet(lightTokens, {
      includeReducedMotion: false,
    });
    expect(withoutReducedMotion).not.toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('applies CSS variables and reduced-motion attribute to document.documentElement when applyToRoot is enabled and cleans up on unmount', () => {
    const { unmount } = render(
      <ThemeProvider defaultMode="dark" reducedMotion="reduce" applyToRoot>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(document.documentElement).toHaveAttribute('data-inpsrcl-theme', 'dark');
    expect(document.documentElement).toHaveAttribute('data-inpsrcl-reduced-motion', 'reduce');
    expect(document.documentElement.style.getPropertyValue('--inpsrcl-color-bg')).toBe(
      darkColors.bg
    );
    expect(document.documentElement.style.getPropertyValue('--inpsrcl-motion-duration-fast')).toBe(
      '0ms'
    );

    unmount();

    expect(document.documentElement).not.toHaveAttribute('data-inpsrcl-theme');
    expect(document.documentElement).not.toHaveAttribute('data-inpsrcl-reduced-motion');
    expect(document.documentElement.style.getPropertyValue('--inpsrcl-color-bg')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--inpsrcl-motion-duration-fast')).toBe(
      ''
    );
  });

  it('defines motion CSS variables and reduced-motion rules in styles.css while keeping primitives.css motion-free', () => {
    const stylesCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/styles.css'),
      'utf8'
    );
    const primitivesCss = fs.readFileSync(
      path.resolve(import.meta.dirname, '../src/primitives/primitives.css'),
      'utf8'
    );

    expect(stylesCss).toContain('--inpsrcl-motion-duration-fast: 120ms;');
    expect(stylesCss).toContain('--inpsrcl-motion-easing-standard: cubic-bezier(0.2, 0, 0, 1);');
    expect(stylesCss).toContain('--inpsrcl-motion-offset-sm: 6px;');
    expect(stylesCss).toContain("[data-inpsrcl-reduced-motion='reduce']");
    expect(stylesCss).toContain('@media (prefers-reduced-motion: reduce)');

    expect(primitivesCss).not.toMatch(/transition|animation|@keyframes|--inpsrcl-motion/);
  });
});
