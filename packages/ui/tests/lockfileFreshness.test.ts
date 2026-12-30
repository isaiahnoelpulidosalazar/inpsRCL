// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(import.meta.dirname, '../../..');

describe('Lockfile, reproducible CI installs, and dependency freshness tooling', () => {
  it('commits a valid lockfileVersion 3 package-lock.json covering all npm workspaces', () => {
    const lockPath = path.join(repoRoot, 'package-lock.json');
    expect(fs.existsSync(lockPath)).toBe(true);

    const rootPkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as {
      name: string;
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8')) as {
      lockfileVersion: number;
      packages: Record<
        string,
        {
          name?: string;
          version?: string;
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
        }
      >;
    };

    expect(lock.lockfileVersion).toBe(3);
    expect(lock.packages['']?.name).toBe(rootPkg.name);
    expect(lock.packages['packages/ui']?.name).toBe('inpsrcl');
    expect(lock.packages['packages/docs']?.name).toBe('@inpsrcl/docs');

    for (const [dep, range] of Object.entries(rootPkg.dependencies ?? {})) {
      expect(lock.packages['']?.dependencies?.[dep]).toBe(range);
    }
    for (const [dep, range] of Object.entries(rootPkg.devDependencies ?? {})) {
      expect(lock.packages['']?.devDependencies?.[dep]).toBe(range);
    }

    expect(rootPkg.scripts?.['deps:check']).toBe('node scripts/check-deps.mjs');
    expect(rootPkg.scripts?.['deps:outdated']).toBe('node scripts/check-deps.mjs --outdated');
    expect(rootPkg.scripts?.['deps:audit']).toBe('node scripts/check-deps.mjs --audit');
    expect(rootPkg.scripts?.['deps:audit:prod']).toBe('node scripts/check-deps.mjs --audit --prod');
  });

  it('uses npm ci and npm lockfile caching in CI and release workflows', () => {
    for (const workflow of ['.github/workflows/ci.yml', '.github/workflows/release.yml']) {
      const yaml = fs.readFileSync(path.join(repoRoot, workflow), 'utf8');
      expect(yaml).toContain("cache: 'npm'");
      expect(yaml).toContain('cache-dependency-path: package-lock.json');
      expect(yaml).toContain('run: npm ci');
      expect(yaml).not.toMatch(/run:\s*npm install\b/);
    }
  });

  it('configures Dependabot and scheduled dependency freshness/audit automation', () => {
    const dependabotPath = path.join(repoRoot, '.github/dependabot.yml');
    const depCheckWorkflowPath = path.join(repoRoot, '.github/workflows/dependency-check.yml');
    const depScriptPath = path.join(repoRoot, 'scripts/check-deps.mjs');

    expect(fs.existsSync(dependabotPath)).toBe(true);
    expect(fs.existsSync(depCheckWorkflowPath)).toBe(true);
    expect(fs.existsSync(depScriptPath)).toBe(true);

    const dependabot = fs.readFileSync(dependabotPath, 'utf8');
    expect(dependabot).toContain("package-ecosystem: 'npm'");
    expect(dependabot).toContain("package-ecosystem: 'github-actions'");
    expect(dependabot).toContain("interval: 'weekly'");

    const depWorkflow = fs.readFileSync(depCheckWorkflowPath, 'utf8');
    expect(depWorkflow).toContain('run: npm ci');
    expect(depWorkflow).toContain('run: npm run deps:check');
    expect(depWorkflow).toContain('run: npm run deps:outdated');
    expect(depWorkflow).toContain('run: npm run deps:audit');
  });
});
