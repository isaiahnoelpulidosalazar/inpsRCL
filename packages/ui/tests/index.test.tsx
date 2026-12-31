import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  INPSRCL_LIBRARY_INFO,
  INPSRCL_VERSION,
  WORKSPACE_PACKAGES,
  getWorkspacePackage,
} from '../src/index';

describe('inpsrcl barrel exports and RTL smoke test', () => {
  it('exports library metadata, version, and workspace helpers', () => {
    expect(INPSRCL_VERSION).toBe('1.1.0');
    expect(INPSRCL_LIBRARY_INFO).toEqual({
      name: 'inpsrcl',
      version: '1.1.0',
      runtimeDependencies: 0,
      stylesheetExport: 'inpsrcl/styles.css',
    });
    expect(WORKSPACE_PACKAGES).toHaveLength(2);
    expect(getWorkspacePackage('ui').packageName).toBe('inpsrcl');
    expect(getWorkspacePackage('docs').packageName).toBe('@inpsrcl/docs');
    expect(() => getWorkspacePackage('unknown' as 'ui')).toThrow('Unknown workspace package');
  });

  it('renders exported metadata with React Testing Library and jest-dom matchers', () => {
    render(
      <section aria-label="inpsrcl package summary">
        <h1>{INPSRCL_LIBRARY_INFO.name}</h1>
        <p data-testid="version">{INPSRCL_LIBRARY_INFO.version}</p>
      </section>
    );

    expect(screen.getByRole('region', { name: 'inpsrcl package summary' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('inpsrcl');
    expect(screen.getByTestId('version')).toHaveTextContent(INPSRCL_VERSION);
  });
});
