import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

const docsTheme = create({
  base: 'light',
  brandTitle: 'inpsRCL Docs',
  brandUrl: './',
  brandImage: './logo.svg',
  brandTarget: '_self',
  colorPrimary: '#0f766e',
  colorSecondary: '#0f766e',
});

addons.setConfig({
  theme: docsTheme,
});
