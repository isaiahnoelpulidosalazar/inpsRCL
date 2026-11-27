import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  getTokens,
  tokensToCssVariables,
  type InsRclThemeMode,
  type InsRclTokenOverrides,
  type InsRclTokens,
} from '../tokens/tokens';

export type ThemeMode = InsRclThemeMode | 'system';
export type ResolvedThemeMode = InsRclThemeMode;

export interface GenerateThemeStylesheetOptions {
  readonly selector?: string;
  readonly prefix?: string;
}

export interface ThemeContextValue {
  readonly mode: ThemeMode;
  readonly resolvedMode: ResolvedThemeMode;
  readonly setMode: (mode: ThemeMode) => void;
  readonly toggleMode: () => void;
  readonly tokens: InsRclTokens;
  readonly cssVariables: Readonly<Record<string, string>>;
  readonly stylesheet: string;
}

export interface ThemeProviderProps {
  readonly children: ReactNode;
  readonly defaultMode?: ThemeMode;
  readonly mode?: ThemeMode;
  readonly onModeChange?: (mode: ThemeMode) => void;
  readonly tokens?: InsRclTokenOverrides;
  readonly prefix?: string;
  readonly applyToRoot?: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemThemeMode(): ResolvedThemeMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function mergeThemeTokens(
  base: InsRclTokens,
  overrides?: InsRclTokenOverrides
): InsRclTokens {
  if (!overrides) {
    return base;
  }

  return {
    mode: base.mode,
    colors: overrides.colors ? { ...base.colors, ...overrides.colors } : base.colors,
    spacing: overrides.spacing ? { ...base.spacing, ...overrides.spacing } : base.spacing,
    radii: overrides.radii ? { ...base.radii, ...overrides.radii } : base.radii,
    shadows: overrides.shadows ? { ...base.shadows, ...overrides.shadows } : base.shadows,
    zIndices: overrides.zIndices ? { ...base.zIndices, ...overrides.zIndices } : base.zIndices,
    typography: overrides.typography
      ? {
          fontFamily: overrides.typography.fontFamily
            ? { ...base.typography.fontFamily, ...overrides.typography.fontFamily }
            : base.typography.fontFamily,
          fontSize: overrides.typography.fontSize
            ? { ...base.typography.fontSize, ...overrides.typography.fontSize }
            : base.typography.fontSize,
          fontWeight: overrides.typography.fontWeight
            ? { ...base.typography.fontWeight, ...overrides.typography.fontWeight }
            : base.typography.fontWeight,
          lineHeight: overrides.typography.lineHeight
            ? { ...base.typography.lineHeight, ...overrides.typography.lineHeight }
            : base.typography.lineHeight,
          letterSpacing: overrides.typography.letterSpacing
            ? { ...base.typography.letterSpacing, ...overrides.typography.letterSpacing }
            : base.typography.letterSpacing,
        }
      : base.typography,
  };
}

function buildPrefixedVariables(themeTokens: InsRclTokens, prefix: string): Record<string, string> {
  const baseVars = tokensToCssVariables(themeTokens);
  if (prefix === 'insrcl') {
    return baseVars;
  }

  const normalizedPrefix = prefix.replace(/^--+/, '').replace(/-+$/, '') || 'insrcl';
  const remapped: Record<string, string> = {};
  for (const [key, value] of Object.entries(baseVars)) {
    const suffix = key.replace(/^--insrcl-/, '');
    remapped[`--${normalizedPrefix}-${suffix}`] = value;
  }
  return remapped;
}

export function generateThemeStylesheet(
  themeTokens: InsRclTokens,
  options: GenerateThemeStylesheetOptions = {}
): string {
  const { selector = ':root', prefix = 'insrcl' } = options;
  const variables = buildPrefixedVariables(themeTokens, prefix);
  const declarations = Object.entries(variables)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n');

  return `${selector} {\n${declarations}\n}`;
}

export function ThemeProvider({
  children,
  defaultMode = 'light',
  mode: controlledMode,
  onModeChange,
  tokens: tokenOverrides,
  prefix = 'insrcl',
  applyToRoot = false,
  className,
  style,
}: ThemeProviderProps) {
  const [uncontrolledMode, setUncontrolledMode] = useState<ThemeMode>(defaultMode);
  const [systemMode, setSystemMode] = useState<ResolvedThemeMode>(() => getSystemThemeMode());

  const activeMode = controlledMode ?? uncontrolledMode;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemMode(event.matches ? 'dark' : 'light');
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => {
        mediaQuery.removeEventListener('change', handleChange);
      };
    }

    mediaQuery.addListener(handleChange);
    return () => {
      mediaQuery.removeListener(handleChange);
    };
  }, []);

  const resolvedMode: ResolvedThemeMode = activeMode === 'system' ? systemMode : activeMode;

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      if (controlledMode === undefined) {
        setUncontrolledMode(nextMode);
      }
      onModeChange?.(nextMode);
    },
    [controlledMode, onModeChange]
  );

  const toggleMode = useCallback(() => {
    setMode(resolvedMode === 'dark' ? 'light' : 'dark');
  }, [resolvedMode, setMode]);

  const mergedTokens = useMemo(
    () => mergeThemeTokens(getTokens(resolvedMode), tokenOverrides),
    [resolvedMode, tokenOverrides]
  );

  const cssVariables = useMemo(
    () => buildPrefixedVariables(mergedTokens, prefix),
    [mergedTokens, prefix]
  );

  const stylesheet = useMemo(
    () =>
      generateThemeStylesheet(mergedTokens, {
        selector: `[data-insrcl-theme="${resolvedMode}"]`,
        prefix,
      }),
    [mergedTokens, prefix, resolvedMode]
  );

  useEffect(() => {
    if (!applyToRoot || typeof document === 'undefined') {
      return;
    }

    const rootEl = document.documentElement;
    const prevTheme = rootEl.getAttribute('data-insrcl-theme');
    const prevProps = new Map<string, string>();

    rootEl.setAttribute('data-insrcl-theme', resolvedMode);
    for (const [name, value] of Object.entries(cssVariables)) {
      prevProps.set(name, rootEl.style.getPropertyValue(name));
      rootEl.style.setProperty(name, value);
    }

    return () => {
      if (prevTheme === null) {
        rootEl.removeAttribute('data-insrcl-theme');
      } else {
        rootEl.setAttribute('data-insrcl-theme', prevTheme);
      }

      for (const [name, prevValue] of prevProps.entries()) {
        if (prevValue) {
          rootEl.style.setProperty(name, prevValue);
        } else {
          rootEl.style.removeProperty(name);
        }
      }
    };
  }, [applyToRoot, cssVariables, resolvedMode]);

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      mode: activeMode,
      resolvedMode,
      setMode,
      toggleMode,
      tokens: mergedTokens,
      cssVariables,
      stylesheet,
    }),
    [activeMode, resolvedMode, setMode, toggleMode, mergedTokens, cssVariables, stylesheet]
  );

  const mergedStyle = useMemo<CSSProperties>(
    () => ({
      ...(cssVariables as CSSProperties),
      ...style,
    }),
    [cssVariables, style]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      <div data-insrcl-theme={resolvedMode} className={className} style={mergedStyle}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
