import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  ThemeProvider,
  darkColors,
  generateThemeStylesheet,
  lightColors,
  lightTokens,
  mergeThemeTokens,
  useTheme,
} from '../src/index';

function ThemeConsumer() {
  const { mode, resolvedMode, setMode, toggleMode, tokens, cssVariables, stylesheet } = useTheme();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="resolved-mode">{resolvedMode}</span>
      <span data-testid="bg">{tokens.colors.bg}</span>
      <span data-testid="accent-var">{cssVariables['--insrcl-color-accent']}</span>
      <span data-testid="stylesheet-snippet">{stylesheet.slice(0, 40)}</span>
      <button type="button" onClick={toggleMode}>
        Toggle theme
      </button>
      <button type="button" onClick={() => setMode('dark')}>
        Set dark
      </button>
    </div>
  );
}

describe('ThemeProvider, useTheme, and stylesheet generator', () => {
  it('throws when useTheme is called outside ThemeProvider', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useTheme())).toThrow(
      'useTheme must be used within a ThemeProvider'
    );
    consoleErrorSpy.mockRestore();
  });

  it('provides light theme by default and injects --insrcl-* CSS variables on container', () => {
    const { container } = render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveAttribute('data-insrcl-theme', 'light');
    expect(wrapper.style.getPropertyValue('--insrcl-color-bg')).toBe(lightColors.bg);
    expect(screen.getByTestId('mode')).toHaveTextContent('light');
    expect(screen.getByTestId('resolved-mode')).toHaveTextContent('light');
    expect(screen.getByTestId('bg')).toHaveTextContent(lightColors.bg);
    expect(screen.getByTestId('accent-var')).toHaveTextContent(lightColors.accent);
  });

  it('toggles and switches modes in uncontrolled mode', () => {
    const { container } = render(
      <ThemeProvider defaultMode="light">
        <ThemeConsumer />
      </ThemeProvider>
    );

    const wrapper = container.firstElementChild as HTMLElement;
    fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(wrapper).toHaveAttribute('data-insrcl-theme', 'dark');
    expect(wrapper.style.getPropertyValue('--insrcl-color-bg')).toBe(darkColors.bg);
    expect(screen.getByTestId('resolved-mode')).toHaveTextContent('dark');
    expect(screen.getByTestId('bg')).toHaveTextContent(darkColors.bg);
  });

  it('supports controlled mode with onModeChange callback', () => {
    const handleModeChange = vi.fn();
    render(
      <ThemeProvider mode="light" onModeChange={handleModeChange}>
        <ThemeConsumer />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Set dark' }));
    expect(handleModeChange).toHaveBeenCalledWith('dark');
    expect(screen.getByTestId('resolved-mode')).toHaveTextContent('light');
  });

  it('merges partial token overrides without mutating base tokens', () => {
    const merged = mergeThemeTokens(lightTokens, {
      colors: { accent: '#1d4ed8' },
      radii: { md: '0.75rem' },
    });

    expect(merged.colors.accent).toBe('#1d4ed8');
    expect(merged.colors.bg).toBe(lightColors.bg);
    expect(merged.radii.md).toBe('0.75rem');
    expect(lightTokens.colors.accent).not.toBe('#1d4ed8');
  });

  it('generates CSS custom property stylesheets with configurable selector and prefix', () => {
    const insrclCss = generateThemeStylesheet(lightTokens);
    expect(insrclCss.startsWith(':root {')).toBe(true);
    expect(insrclCss).toContain(`--insrcl-color-bg: ${lightColors.bg};`);

    const uiCss = generateThemeStylesheet(lightTokens, {
      selector: '[data-theme="light"]',
      prefix: 'ui',
    });
    expect(uiCss.startsWith('[data-theme="light"] {')).toBe(true);
    expect(uiCss).toContain(`--ui-color-bg: ${lightColors.bg};`);
  });

  it('applies CSS variables to document.documentElement when applyToRoot is enabled and cleans up on unmount', () => {
    const { unmount } = render(
      <ThemeProvider defaultMode="dark" applyToRoot>
        <ThemeConsumer />
      </ThemeProvider>
    );

    expect(document.documentElement).toHaveAttribute('data-insrcl-theme', 'dark');
    expect(document.documentElement.style.getPropertyValue('--insrcl-color-bg')).toBe(
      darkColors.bg
    );

    unmount();

    expect(document.documentElement).not.toHaveAttribute('data-insrcl-theme');
    expect(document.documentElement.style.getPropertyValue('--insrcl-color-bg')).toBe('');
  });
});
