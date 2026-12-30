import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  getTokens,
  reducedMotionTokens,
  tokensToCssVariables,
  type InpsRclThemeMode,
  type InpsRclTokenOverrides,
  type InpsRclTokens,
} from '../tokens/tokens';

export type ThemeMode = InpsRclThemeMode | 'system';
export type ResolvedThemeMode = InpsRclThemeMode;
export type ReducedMotionMode = 'system' | 'reduce' | 'no-preference';

export interface GenerateThemeStylesheetOptions {
  readonly selector?: string;
  readonly prefix?: string;
  readonly includeReducedMotion?: boolean;
}

export interface ThemeContextValue {
  readonly mode: ThemeMode;
  readonly resolvedMode: ResolvedThemeMode;
  readonly setMode: (mode: ThemeMode) => void;
  readonly toggleMode: () => void;
  readonly reducedMotion: ReducedMotionMode;
  readonly prefersReducedMotion: boolean;
  readonly tokens: InpsRclTokens;
  readonly cssVariables: Readonly<Record<string, string>>;
  readonly stylesheet: string;
}

export interface ThemeProviderProps {
  readonly children: ReactNode;
  readonly defaultMode?: ThemeMode;
  readonly mode?: ThemeMode;
  readonly onModeChange?: (mode: ThemeMode) => void;
  readonly reducedMotion?: ReducedMotionMode;
  readonly tokens?: InpsRclTokenOverrides;
  readonly prefix?: string;
  readonly applyToRoot?: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
}

const COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getMediaQueryList(query: string): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  return window.matchMedia(query) ?? null;
}

function getSystemThemeMode(): ResolvedThemeMode {
  const mql = getMediaQueryList(COLOR_SCHEME_QUERY);
  return mql?.matches ? 'dark' : 'light';
}

function getSystemReducedMotion(): boolean {
  const mql = getMediaQueryList(REDUCED_MOTION_QUERY);
  return Boolean(mql?.matches);
}

function subscribeToMediaQuery(query: string, onChange: (matches: boolean) => void): () => void {
  const mql = getMediaQueryList(query);
  if (!mql) {
    return () => undefined;
  }

  const handleChange = (event: MediaQueryListEvent) => {
    onChange(event.matches);
  };

  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', handleChange);
    return () => {
      mql.removeEventListener('change', handleChange);
    };
  }

  if (typeof mql.addListener === 'function') {
    mql.addListener(handleChange);
    return () => {
      mql.removeListener(handleChange);
    };
  }

  return () => undefined;
}

const noopSubscribe = () => () => undefined;

function subscribeToSystemReducedMotion(onStoreChange: () => void): () => void {
  return subscribeToMediaQuery(REDUCED_MOTION_QUERY, () => {
    onStoreChange();
  });
}

function getSystemReducedMotionServerSnapshot(): boolean {
  return false;
}

export function mergeThemeTokens(
  base: InpsRclTokens,
  overrides?: InpsRclTokenOverrides
): InpsRclTokens {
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
    motion: overrides.motion
      ? {
          duration: overrides.motion.duration
            ? { ...base.motion.duration, ...overrides.motion.duration }
            : base.motion.duration,
          easing: overrides.motion.easing
            ? { ...base.motion.easing, ...overrides.motion.easing }
            : base.motion.easing,
          offset: overrides.motion.offset
            ? { ...base.motion.offset, ...overrides.motion.offset }
            : base.motion.offset,
        }
      : base.motion,
  };
}

function normalizePrefix(prefix: string): string {
  return prefix.replace(/^--+/, '').replace(/-+$/, '') || 'inpsrcl';
}

function buildPrefixedVariables(
  themeTokens: InpsRclTokens,
  prefix: string
): Record<string, string> {
  const baseVars = tokensToCssVariables(themeTokens);
  if (prefix === 'inpsrcl') {
    return baseVars;
  }

  const normalizedPrefix = normalizePrefix(prefix);
  const remapped: Record<string, string> = {};
  for (const [key, value] of Object.entries(baseVars)) {
    const suffix = key.replace(/^--inpsrcl-/, '');
    remapped[`--${normalizedPrefix}-${suffix}`] = value;
  }
  return remapped;
}

export function generateThemeStylesheet(
  themeTokens: InpsRclTokens,
  options: GenerateThemeStylesheetOptions = {}
): string {
  const { selector = ':root', prefix = 'inpsrcl', includeReducedMotion = true } = options;
  const variables = buildPrefixedVariables(themeTokens, prefix);
  const declarations = Object.entries(variables)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join('\n');

  const baseBlock = `${selector} {\n${declarations}\n}`;
  if (!includeReducedMotion) {
    return baseBlock;
  }

  const normalizedPrefix = normalizePrefix(prefix);
  const motionPrefix = `--${normalizedPrefix}-motion-`;
  const reducedVars = buildPrefixedVariables(
    { ...themeTokens, motion: reducedMotionTokens },
    prefix
  );
  const reducedDeclarations = Object.entries(reducedVars)
    .filter(([name]) => name.startsWith(motionPrefix))
    .map(([name, value]) => `    ${name}: ${value};`)
    .join('\n');

  return `${baseBlock}\n\n@media (prefers-reduced-motion: reduce) {\n  ${selector} {\n${reducedDeclarations}\n  }\n}`;
}

export function ThemeProvider({
  children,
  defaultMode = 'light',
  mode: controlledMode,
  onModeChange,
  reducedMotion = 'system',
  tokens: tokenOverrides,
  prefix = 'inpsrcl',
  applyToRoot = false,
  className,
  style,
}: ThemeProviderProps) {
  const [uncontrolledMode, setUncontrolledMode] = useState<ThemeMode>(defaultMode);
  const [systemMode, setSystemMode] = useState<ResolvedThemeMode>(() => getSystemThemeMode());
  const systemReducedMotion = useSyncExternalStore(
    reducedMotion === 'system' ? subscribeToSystemReducedMotion : noopSubscribe,
    reducedMotion === 'system' ? getSystemReducedMotion : getSystemReducedMotionServerSnapshot,
    getSystemReducedMotionServerSnapshot
  );

  const activeMode = controlledMode ?? uncontrolledMode;

  useEffect(() => {
    return subscribeToMediaQuery(COLOR_SCHEME_QUERY, (matches) => {
      setSystemMode(matches ? 'dark' : 'light');
    });
  }, []);

  const resolvedMode: ResolvedThemeMode = activeMode === 'system' ? systemMode : activeMode;
  const prefersReducedMotion =
    reducedMotion === 'reduce'
      ? true
      : reducedMotion === 'no-preference'
        ? false
        : systemReducedMotion;
  const reducedMotionAttr = prefersReducedMotion ? 'reduce' : 'no-preference';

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

  const mergedTokens = useMemo(() => {
    const baseWithOverrides = mergeThemeTokens(getTokens(resolvedMode), tokenOverrides);
    if (!prefersReducedMotion) {
      return baseWithOverrides;
    }
    return {
      ...baseWithOverrides,
      motion: reducedMotionTokens,
    };
  }, [resolvedMode, tokenOverrides, prefersReducedMotion]);

  const cssVariables = useMemo(
    () => buildPrefixedVariables(mergedTokens, prefix),
    [mergedTokens, prefix]
  );

  const stylesheet = useMemo(
    () =>
      generateThemeStylesheet(mergedTokens, {
        selector: `[data-inpsrcl-theme="${resolvedMode}"]`,
        prefix,
        includeReducedMotion: reducedMotion !== 'no-preference',
      }),
    [mergedTokens, prefix, reducedMotion, resolvedMode]
  );

  useEffect(() => {
    if (!applyToRoot || typeof document === 'undefined') {
      return;
    }

    const rootEl = document.documentElement;
    const prevTheme = rootEl.getAttribute('data-inpsrcl-theme');
    const prevReducedMotion = rootEl.getAttribute('data-inpsrcl-reduced-motion');
    const prevProps = new Map<string, string>();

    rootEl.setAttribute('data-inpsrcl-theme', resolvedMode);
    rootEl.setAttribute('data-inpsrcl-reduced-motion', reducedMotionAttr);
    for (const [name, value] of Object.entries(cssVariables)) {
      prevProps.set(name, rootEl.style.getPropertyValue(name));
      rootEl.style.setProperty(name, value);
    }

    return () => {
      if (prevTheme === null) {
        rootEl.removeAttribute('data-inpsrcl-theme');
      } else {
        rootEl.setAttribute('data-inpsrcl-theme', prevTheme);
      }

      if (prevReducedMotion === null) {
        rootEl.removeAttribute('data-inpsrcl-reduced-motion');
      } else {
        rootEl.setAttribute('data-inpsrcl-reduced-motion', prevReducedMotion);
      }

      for (const [name, prevValue] of prevProps.entries()) {
        if (prevValue) {
          rootEl.style.setProperty(name, prevValue);
        } else {
          rootEl.style.removeProperty(name);
        }
      }
    };
  }, [applyToRoot, cssVariables, reducedMotionAttr, resolvedMode]);

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      mode: activeMode,
      resolvedMode,
      setMode,
      toggleMode,
      reducedMotion,
      prefersReducedMotion,
      tokens: mergedTokens,
      cssVariables,
      stylesheet,
    }),
    [
      activeMode,
      resolvedMode,
      setMode,
      toggleMode,
      reducedMotion,
      prefersReducedMotion,
      mergedTokens,
      cssVariables,
      stylesheet,
    ]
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
      <div
        data-inpsrcl-theme={resolvedMode}
        data-inpsrcl-reduced-motion={reducedMotionAttr}
        className={className}
        style={mergedStyle}
      >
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

export function useReducedMotion(): boolean {
  const theme = useContext(ThemeContext);
  const systemReducedMotion = useSyncExternalStore(
    theme ? noopSubscribe : subscribeToSystemReducedMotion,
    theme ? getSystemReducedMotionServerSnapshot : getSystemReducedMotion,
    getSystemReducedMotionServerSnapshot
  );

  return theme ? theme.prefersReducedMotion : systemReducedMotion;
}
