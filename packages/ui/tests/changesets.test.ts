// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(import.meta.dirname, '../../..');

describe('Changesets versioning and release configuration', () => {
  it('configures .changeset/config.json for public SemVer releases of inpsrcl', () => {
    const configPath = path.join(repoRoot, '.changeset/config.json');
    expect(fs.existsSync(configPath)).toBe(true);

    const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
      changelog: string;
      commit: boolean;
      access: string;
      baseBranch: string;
      updateInternalDependencies: string;
      ignore: string[];
    };

    expect(config.changelog).toBe('@changesets/cli/changelog');
    expect(config.commit).toBe(false);
    expect(config.access).toBe('public');
    expect(config.baseBranch).toBe('main');
    expect(config.updateInternalDependencies).toBe('patch');
    expect(config.ignore).toContain('@inpsrcl/docs');
  });

  it('defines @changesets/cli devDependency and root changeset/version/release scripts', () => {
    const pkgJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(pkgJson.devDependencies?.['@changesets/cli']).toBeDefined();
    expect(pkgJson.scripts?.changeset).toBe('changeset');
    expect(pkgJson.scripts?.version).toBe('changeset version');
    expect(pkgJson.scripts?.release).toContain('npm run build:ui');
    expect(pkgJson.scripts?.release).toContain('npm run check:ui');
    expect(pkgJson.scripts?.release).toContain('changeset publish');
  });
});
