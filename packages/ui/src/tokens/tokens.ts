export type InsRclThemeMode = 'light' | 'dark';

export interface InsRclColorTokens {
  readonly bg: string;
  readonly bgSubtle: string;
  readonly surface: string;
  readonly surfaceRaised: string;
  readonly surfaceInteractive: string;
  readonly border: string;
  readonly borderStrong: string;
  readonly text: string;
  readonly muted: string;
  readonly textInverse: string;
  readonly accent: string;
  readonly accentHover: string;
  readonly accentActive: string;
  readonly accentSubtle: string;
  readonly accentContrast: string;
  readonly focusRing: string;
  readonly info: string;
  readonly infoSubtle: string;
  readonly success: string;
  readonly successSubtle: string;
  readonly warning: string;
  readonly warningSubtle: string;
  readonly danger: string;
  readonly dangerSubtle: string;
  readonly overlay: string;
}

export interface InsRclSpacingTokens {
  readonly '0': string;
  readonly px: string;
  readonly '0.5': string;
  readonly '1': string;
  readonly '1.5': string;
  readonly '2': string;
  readonly '2.5': string;
  readonly '3': string;
  readonly '3.5': string;
  readonly '4': string;
  readonly '5': string;
  readonly '6': string;
  readonly '8': string;
  readonly '10': string;
  readonly '12': string;
  readonly '16': string;
  readonly '20': string;
  readonly '24': string;
}

export interface InsRclRadiiTokens {
  readonly none: string;
  readonly xs: string;
  readonly sm: string;
  readonly md: string;
  readonly lg: string;
  readonly xl: string;
  readonly '2xl': string;
  readonly full: string;
}

export interface InsRclShadowTokens {
  readonly none: string;
  readonly xs: string;
  readonly sm: string;
  readonly md: string;
  readonly lg: string;
  readonly xl: string;
  readonly focus: string;
}

export interface InsRclZIndexTokens {
  readonly base: number;
  readonly raised: number;
  readonly dropdown: number;
  readonly sticky: number;
  readonly overlay: number;
  readonly modal: number;
  readonly popover: number;
  readonly toast: number;
  readonly tooltip: number;
}

export interface InsRclTypographyFontFamilyTokens {
  readonly sans: string;
  readonly mono: string;
}

export interface InsRclTypographyFontSizeTokens {
  readonly xs: string;
  readonly sm: string;
  readonly base: string;
  readonly lg: string;
  readonly xl: string;
  readonly '2xl': string;
  readonly '3xl': string;
}

export interface InsRclTypographyFontWeightTokens {
  readonly regular: number;
  readonly medium: number;
  readonly semibold: number;
  readonly bold: number;
}

export interface InsRclTypographyLineHeightTokens {
  readonly tight: string;
  readonly snug: string;
  readonly normal: string;
  readonly relaxed: string;
}

export interface InsRclTypographyLetterSpacingTokens {
  readonly tight: string;
  readonly normal: string;
  readonly wide: string;
}

export interface InsRclTypographyTokens {
  readonly fontFamily: InsRclTypographyFontFamilyTokens;
  readonly fontSize: InsRclTypographyFontSizeTokens;
  readonly fontWeight: InsRclTypographyFontWeightTokens;
  readonly lineHeight: InsRclTypographyLineHeightTokens;
  readonly letterSpacing: InsRclTypographyLetterSpacingTokens;
}

export interface InsRclMotionDurationTokens {
  readonly instant: string;
  readonly fast: string;
  readonly normal: string;
  readonly moderate: string;
  readonly slow: string;
}

export interface InsRclMotionEasingTokens {
  readonly standard: string;
  readonly enter: string;
  readonly exit: string;
  readonly linear: string;
}

export interface InsRclMotionOffsetTokens {
  readonly xs: string;
  readonly sm: string;
  readonly md: string;
  readonly pressScale: string;
  readonly enterScale: string;
}

export interface InsRclMotionTokens {
  readonly duration: InsRclMotionDurationTokens;
  readonly easing: InsRclMotionEasingTokens;
  readonly offset: InsRclMotionOffsetTokens;
}

export interface InsRclTokens {
  readonly mode: InsRclThemeMode;
  readonly colors: InsRclColorTokens;
  readonly spacing: InsRclSpacingTokens;
  readonly radii: InsRclRadiiTokens;
  readonly shadows: InsRclShadowTokens;
  readonly zIndices: InsRclZIndexTokens;
  readonly typography: InsRclTypographyTokens;
  readonly motion: InsRclMotionTokens;
}

export interface InsRclTokenOverrides {
  readonly colors?: Partial<InsRclColorTokens>;
  readonly spacing?: Partial<InsRclSpacingTokens>;
  readonly radii?: Partial<InsRclRadiiTokens>;
  readonly shadows?: Partial<InsRclShadowTokens>;
  readonly zIndices?: Partial<InsRclZIndexTokens>;
  readonly typography?: {
    readonly fontFamily?: Partial<InsRclTypographyFontFamilyTokens>;
    readonly fontSize?: Partial<InsRclTypographyFontSizeTokens>;
    readonly fontWeight?: Partial<InsRclTypographyFontWeightTokens>;
    readonly lineHeight?: Partial<InsRclTypographyLineHeightTokens>;
    readonly letterSpacing?: Partial<InsRclTypographyLetterSpacingTokens>;
  };
  readonly motion?: {
    readonly duration?: Partial<InsRclMotionDurationTokens>;
    readonly easing?: Partial<InsRclMotionEasingTokens>;
    readonly offset?: Partial<InsRclMotionOffsetTokens>;
  };
}

export type InsRclCssVariableName = `--insrcl-${string}`;
export type InsRclCssVariableMap = Record<InsRclCssVariableName, string>;

export const lightColors: InsRclColorTokens = {
  bg: '#f8fafc',
  bgSubtle: '#f1f5f9',
  surface: '#ffffff',
  surfaceRaised: '#ffffff',
  surfaceInteractive: '#f8fafc',
  border: '#e2e8f0',
  borderStrong: '#cbd5e1',
  text: '#0f172a',
  muted: '#475569',
  textInverse: '#ffffff',
  accent: '#0f766e',
  accentHover: '#115e59',
  accentActive: '#134e4a',
  accentSubtle: '#f0fdfa',
  accentContrast: '#ffffff',
  focusRing: '#0d9488',
  info: '#0369a1',
  infoSubtle: '#f0f9ff',
  success: '#15803d',
  successSubtle: '#f0fdf4',
  warning: '#b45309',
  warningSubtle: '#fffbeb',
  danger: '#b91c1c',
  dangerSubtle: '#fef2f2',
  overlay: 'rgba(15, 23, 42, 0.5)',
};

export const darkColors: InsRclColorTokens = {
  bg: '#090d16',
  bgSubtle: '#111827',
  surface: '#111827',
  surfaceRaised: '#1e293b',
  surfaceInteractive: '#1e293b',
  border: '#1f2937',
  borderStrong: '#334155',
  text: '#f8fafc',
  muted: '#94a3b8',
  textInverse: '#0f172a',
  accent: '#14b8a6',
  accentHover: '#2dd4bf',
  accentActive: '#0d9488',
  accentSubtle: 'rgba(20, 184, 166, 0.14)',
  accentContrast: '#042f2e',
  focusRing: '#2dd4bf',
  info: '#38bdf8',
  infoSubtle: 'rgba(56, 189, 248, 0.14)',
  success: '#4ade80',
  successSubtle: 'rgba(74, 222, 128, 0.14)',
  warning: '#fbbf24',
  warningSubtle: 'rgba(251, 191, 36, 0.14)',
  danger: '#f87171',
  dangerSubtle: 'rgba(248, 113, 113, 0.14)',
  overlay: 'rgba(2, 6, 23, 0.72)',
};

export const spacingTokens: InsRclSpacingTokens = {
  '0': '0px',
  px: '1px',
  '0.5': '0.125rem',
  '1': '0.25rem',
  '1.5': '0.375rem',
  '2': '0.5rem',
  '2.5': '0.625rem',
  '3': '0.75rem',
  '3.5': '0.875rem',
  '4': '1rem',
  '5': '1.25rem',
  '6': '1.5rem',
  '8': '2rem',
  '10': '2.5rem',
  '12': '3rem',
  '16': '4rem',
  '20': '5rem',
  '24': '6rem',
};

export const radiiTokens: InsRclRadiiTokens = {
  none: '0px',
  xs: '0.125rem',
  sm: '0.25rem',
  md: '0.5rem',
  lg: '0.75rem',
  xl: '1rem',
  '2xl': '1.5rem',
  full: '9999px',
};

export const lightShadows: InsRclShadowTokens = {
  none: 'none',
  xs: '0 1px 2px 0 rgba(15, 23, 42, 0.05)',
  sm: '0 1px 3px 0 rgba(15, 23, 42, 0.08), 0 1px 2px -1px rgba(15, 23, 42, 0.06)',
  md: '0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.05)',
  lg: '0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04)',
  xl: '0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.04)',
  focus: '0 0 0 3px rgba(13, 148, 136, 0.3)',
};

export const darkShadows: InsRclShadowTokens = {
  none: 'none',
  xs: '0 1px 2px 0 rgba(0, 0, 0, 0.45)',
  sm: '0 1px 3px 0 rgba(0, 0, 0, 0.55), 0 1px 2px -1px rgba(0, 0, 0, 0.45)',
  md: '0 4px 8px -1px rgba(0, 0, 0, 0.6), 0 2px 4px -2px rgba(0, 0, 0, 0.45)',
  lg: '0 10px 18px -3px rgba(0, 0, 0, 0.65), 0 4px 6px -4px rgba(0, 0, 0, 0.5)',
  xl: '0 20px 28px -5px rgba(0, 0, 0, 0.72), 0 8px 10px -6px rgba(0, 0, 0, 0.55)',
  focus: '0 0 0 3px rgba(45, 212, 191, 0.35)',
};

export const zIndexTokens: InsRclZIndexTokens = {
  base: 0,
  raised: 10,
  dropdown: 100,
  sticky: 200,
  overlay: 300,
  modal: 400,
  popover: 500,
  toast: 600,
  tooltip: 700,
};

export const typographyTokens: InsRclTypographyTokens = {
  fontFamily: {
    sans: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  fontSize: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
  },
  fontWeight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: '1.25',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
  },
  letterSpacing: {
    tight: '-0.025em',
    normal: '0em',
    wide: '0.05em',
  },
};

export const motionTokens: InsRclMotionTokens = {
  duration: {
    instant: '0ms',
    fast: '120ms',
    normal: '160ms',
    moderate: '220ms',
    slow: '280ms',
  },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    enter: 'cubic-bezier(0.16, 1, 0.3, 1)',
    exit: 'cubic-bezier(0.4, 0, 1, 1)',
    linear: 'linear',
  },
  offset: {
    xs: '4px',
    sm: '6px',
    md: '12px',
    pressScale: '0.98',
    enterScale: '0.97',
  },
};

export const reducedMotionTokens: InsRclMotionTokens = {
  duration: {
    instant: '0ms',
    fast: '0ms',
    normal: '0ms',
    moderate: '0ms',
    slow: '0ms',
  },
  easing: {
    standard: 'linear',
    enter: 'linear',
    exit: 'linear',
    linear: 'linear',
  },
  offset: {
    xs: '0px',
    sm: '0px',
    md: '0px',
    pressScale: '1',
    enterScale: '1',
  },
};

export const lightTokens: InsRclTokens = {
  mode: 'light',
  colors: lightColors,
  spacing: spacingTokens,
  radii: radiiTokens,
  shadows: lightShadows,
  zIndices: zIndexTokens,
  typography: typographyTokens,
  motion: motionTokens,
};

export const darkTokens: InsRclTokens = {
  mode: 'dark',
  colors: darkColors,
  spacing: spacingTokens,
  radii: radiiTokens,
  shadows: darkShadows,
  zIndices: zIndexTokens,
  typography: typographyTokens,
  motion: motionTokens,
};

export const tokens: Record<InsRclThemeMode, InsRclTokens> = {
  light: lightTokens,
  dark: darkTokens,
};

export function getTokens(mode: InsRclThemeMode): InsRclTokens {
  return tokens[mode];
}

function toKebabCase(value: string): string {
  return value.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

function sanitizeTokenKey(key: string): string {
  return toKebabCase(key).replace(/\./g, '_');
}

export function tokensToCssVariables(themeTokens: InsRclTokens): InsRclCssVariableMap {
  const vars: InsRclCssVariableMap = {};

  for (const [key, value] of Object.entries(themeTokens.colors)) {
    vars[`--insrcl-color-${toKebabCase(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.spacing)) {
    vars[`--insrcl-space-${sanitizeTokenKey(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.radii)) {
    vars[`--insrcl-radius-${toKebabCase(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.shadows)) {
    vars[`--insrcl-shadow-${toKebabCase(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.zIndices)) {
    vars[`--insrcl-z-${toKebabCase(key)}`] = String(value);
  }

  vars['--insrcl-font-sans'] = themeTokens.typography.fontFamily.sans;
  vars['--insrcl-font-mono'] = themeTokens.typography.fontFamily.mono;

  for (const [key, value] of Object.entries(themeTokens.typography.fontSize)) {
    vars[`--insrcl-text-${toKebabCase(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.typography.fontWeight)) {
    vars[`--insrcl-weight-${toKebabCase(key)}`] = String(value);
  }

  for (const [key, value] of Object.entries(themeTokens.typography.lineHeight)) {
    vars[`--insrcl-leading-${toKebabCase(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.typography.letterSpacing)) {
    vars[`--insrcl-tracking-${toKebabCase(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.motion.duration)) {
    vars[`--insrcl-motion-duration-${toKebabCase(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.motion.easing)) {
    vars[`--insrcl-motion-easing-${toKebabCase(key)}`] = value;
  }

  for (const [key, value] of Object.entries(themeTokens.motion.offset)) {
    vars[`--insrcl-motion-offset-${toKebabCase(key)}`] = value;
  }

  return vars;
}
