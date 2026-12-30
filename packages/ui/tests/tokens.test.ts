import { describe, expect, it } from 'vitest';
import {
  darkColors,
  darkShadows,
  darkTokens,
  getTokens,
  lightColors,
  lightShadows,
  lightTokens,
  motionTokens,
  radiiTokens,
  reducedMotionTokens,
  spacingTokens,
  tokens,
  tokensToCssVariables,
  typographyTokens,
  zIndexTokens,
} from '../src/index';

describe('inpsrcl design tokens', () => {
  it('defines distinct light and dark color palettes with full semantic keys', () => {
    expect(Object.keys(lightColors)).toEqual(Object.keys(darkColors));
    expect(lightTokens.mode).toBe('light');
    expect(darkTokens.mode).toBe('dark');
    expect(lightColors.bg).not.toBe(darkColors.bg);
    expect(lightColors.surface).not.toBe(darkColors.surface);
    expect(lightColors.text).not.toBe(darkColors.text);
    expect(lightShadows.sm).not.toBe(darkShadows.sm);
  });

  it('provides spacing, border radii, z-index, typography, and motion scales', () => {
    expect(spacingTokens['0']).toBe('0px');
    expect(spacingTokens['4']).toBe('1rem');
    expect(radiiTokens.md).toBe('0.5rem');
    expect(radiiTokens.full).toBe('9999px');
    expect(zIndexTokens.base).toBe(0);
    expect(zIndexTokens.modal).toBeGreaterThan(zIndexTokens.overlay);
    expect(zIndexTokens.tooltip).toBeGreaterThan(zIndexTokens.toast);
    expect(typographyTokens.fontSize.base).toBe('1rem');
    expect(typographyTokens.fontWeight.semibold).toBe(600);
    expect(typographyTokens.lineHeight.normal).toBe('1.5');
    expect(motionTokens.duration.fast).toBe('120ms');
    expect(motionTokens.duration.normal).toBe('160ms');
    expect(motionTokens.duration.moderate).toBe('220ms');
    expect(motionTokens.easing.standard).toBe('cubic-bezier(0.2, 0, 0, 1)');
    expect(motionTokens.offset.sm).toBe('6px');
    expect(reducedMotionTokens.duration.fast).toBe('0ms');
    expect(reducedMotionTokens.duration.moderate).toBe('0ms');
    expect(reducedMotionTokens.offset.sm).toBe('0px');
    expect(reducedMotionTokens.offset.enterScale).toBe('1');
  });

  it('retrieves theme tokens via tokens map and getTokens helper', () => {
    expect(tokens.light).toBe(lightTokens);
    expect(tokens.dark).toBe(darkTokens);
    expect(getTokens('light')).toBe(lightTokens);
    expect(getTokens('dark')).toBe(darkTokens);
  });

  it('maps theme tokens to --inpsrcl-* CSS custom properties', () => {
    const lightVars = tokensToCssVariables(lightTokens);
    const darkVars = tokensToCssVariables(darkTokens);

    expect(lightVars['--inpsrcl-color-bg']).toBe(lightColors.bg);
    expect(lightVars['--inpsrcl-color-accent-contrast']).toBe(lightColors.accentContrast);
    expect(lightVars['--inpsrcl-space-4']).toBe('1rem');
    expect(lightVars['--inpsrcl-space-0_5']).toBe('0.125rem');
    expect(lightVars['--inpsrcl-radius-md']).toBe('0.5rem');
    expect(lightVars['--inpsrcl-shadow-md']).toBe(lightShadows.md);
    expect(lightVars['--inpsrcl-z-modal']).toBe(String(zIndexTokens.modal));
    expect(lightVars['--inpsrcl-font-sans']).toBe(typographyTokens.fontFamily.sans);
    expect(lightVars['--inpsrcl-text-base']).toBe('1rem');
    expect(lightVars['--inpsrcl-weight-semibold']).toBe('600');
    expect(lightVars['--inpsrcl-leading-normal']).toBe('1.5');
    expect(lightVars['--inpsrcl-tracking-tight']).toBe('-0.025em');
    expect(lightVars['--inpsrcl-motion-duration-fast']).toBe('120ms');
    expect(lightVars['--inpsrcl-motion-duration-normal']).toBe('160ms');
    expect(lightVars['--inpsrcl-motion-duration-moderate']).toBe('220ms');
    expect(lightVars['--inpsrcl-motion-easing-standard']).toBe('cubic-bezier(0.2, 0, 0, 1)');
    expect(lightVars['--inpsrcl-motion-easing-enter']).toBe('cubic-bezier(0.16, 1, 0.3, 1)');
    expect(lightVars['--inpsrcl-motion-offset-sm']).toBe('6px');
    expect(lightVars['--inpsrcl-motion-offset-press-scale']).toBe('0.98');
    expect(lightVars['--inpsrcl-motion-offset-enter-scale']).toBe('0.97');

    expect(darkVars['--inpsrcl-color-bg']).toBe(darkColors.bg);
    expect(darkVars['--inpsrcl-color-focus-ring']).toBe(darkColors.focusRing);
    expect(darkVars['--inpsrcl-motion-duration-fast']).toBe('120ms');
  });
});
