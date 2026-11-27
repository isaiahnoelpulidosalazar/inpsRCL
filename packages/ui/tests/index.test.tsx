import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  INSRCL_LIBRARY_INFO,
  INSRCL_VERSION,
  WORKSPACE_PACKAGES,
  getWorkspacePackage,
} from '../src/index';

describe('insrcl barrel exports and RTL smoke test', () => {
  it('exports library metadata, version, and workspace helpers', () => {
    expect(INSRCL_VERSION).toBe('0.1.0');
    expect(INSRCL_LIBRARY_INFO).toEqual({
      name: 'insrcl',
      version: '0.1.0',
      runtimeDependencies: 0,
      stylesheetExport: 'insrcl/styles.css',
    });
    expect(WORKSPACE_PACKAGES).toHaveLength(2);
    expect(getWorkspacePackage('ui').packageName).toBe('insrcl');
    expect(getWorkspacePackage('docs').packageName).toBe('@insrcl/docs');
    expect(() => getWorkspacePackage('unknown' as 'ui')).toThrow('Unknown workspace package');
  });

  it('renders exported metadata with React Testing Library and jest-dom matchers', () => {
    render(
      <section aria-label="insrcl package summary">
        <h1>{INSRCL_LIBRARY_INFO.name}</h1>
        <p data-testid="version">{INSRCL_LIBRARY_INFO.version}</p>
      </section>
    );

    expect(screen.getByRole('region', { name: 'insrcl package summary' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('insrcl');
    expect(screen.getByTestId('version')).toHaveTextContent(INSRCL_VERSION);
  });
});
