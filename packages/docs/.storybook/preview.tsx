import type { Decorator, Preview } from '@storybook/react';
import { ThemeProvider, type ThemeMode } from 'inpsrcl';
import 'inpsrcl/styles.css';

const resolveToolbarTheme = (value: unknown): ThemeMode => {
  if (value === 'light' || value === 'dark' || value === 'system') {
    return value;
  }
  return 'light';
};

export const withThemeProvider: Decorator = (Story, context) => {
  const mode = resolveToolbarTheme(context.globals.theme);

  return (
    <ThemeProvider
      mode={mode}
      applyToRoot
      style={{
        minHeight: '100%',
        padding: '1.5rem',
        backgroundColor: 'var(--inpsrcl-color-bg)',
        color: 'var(--inpsrcl-color-text)',
        fontFamily: 'var(--inpsrcl-font-sans)',
        borderRadius: 'var(--inpsrcl-radius-md)',
        transition: 'background-color 150ms ease, color 150ms ease',
      }}
    >
      <Story />
    </ThemeProvider>
  );
};

const preview: Preview = {
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Global inpsRCL color mode',
      defaultValue: 'light',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: [
          { value: 'light', icon: 'sun', title: 'Light' },
          { value: 'dark', icon: 'moon', title: 'Dark' },
          { value: 'system', icon: 'browser', title: 'System' },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [withThemeProvider],
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
