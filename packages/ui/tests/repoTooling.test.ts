// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(import.meta.dirname, '../../..');

describe('Repository governance, Docker Compose, and CI coverage enforcement', () => {
  it('provides CHANGELOG.md, packages/ui/CHANGELOG.md, and CONTRIBUTING.md aligned with v1.1.1', () => {
    const rootChangelog = fs.readFileSync(path.join(repoRoot, 'CHANGELOG.md'), 'utf8');
    const uiChangelog = fs.readFileSync(path.join(repoRoot, 'packages/ui/CHANGELOG.md'), 'utf8');
    const contributing = fs.readFileSync(path.join(repoRoot, 'CONTRIBUTING.md'), 'utf8');

    expect(rootChangelog).toContain('## [1.1.1]');
    expect(rootChangelog).toContain('## [1.1.0]');
    expect(rootChangelog).toContain('## [1.0.0]');
    expect(uiChangelog).toContain('# inpsrcl');
    expect(uiChangelog).toContain('## 1.1.1');
    expect(uiChangelog).toContain('## 1.1.0');
    expect(uiChangelog).toContain('## 1.0.0');
    expect(contributing).toContain('npm ci');
    expect(contributing).toContain('npm run test:coverage');
    expect(contributing).toContain('npm run changeset');
  });

  it('configures Dockerfile, .dockerignore, and docker-compose.yml for demo site and Storybook', () => {
    const dockerfile = fs.readFileSync(path.join(repoRoot, 'Dockerfile'), 'utf8');
    const dockerignore = fs.readFileSync(path.join(repoRoot, '.dockerignore'), 'utf8');
    const compose = fs.readFileSync(path.join(repoRoot, 'docker-compose.yml'), 'utf8');
    const staticServer = fs.readFileSync(path.join(repoRoot, 'scripts/serve-static.mjs'), 'utf8');

    expect(dockerfile).toContain('RUN npm ci');
    expect(dockerfile).toContain('AS web');
    expect(dockerfile).toContain('AS storybook');
    expect(dockerignore).toContain('node_modules/');
    expect(compose).toContain('target: web');
    expect(compose).toContain("'3000:3000'");
    expect(compose).toContain('target: storybook');
    expect(compose).toContain("'6006:6006'");
    expect(staticServer).toContain('X-Content-Type-Options');
  });

  it('enforces V8 coverage thresholds in vitest.config.ts and runs test:coverage in CI', () => {
    const vitestConfig = fs.readFileSync(
      path.join(repoRoot, 'packages/ui/vitest.config.ts'),
      'utf8'
    );
    const ciYaml = fs.readFileSync(path.join(repoRoot, '.github/workflows/ci.yml'), 'utf8');

    expect(vitestConfig).toContain("provider: 'v8'");
    expect(vitestConfig).toContain('thresholds:');
    expect(vitestConfig).toContain('statements:');
    expect(vitestConfig).toContain('branches:');
    expect(vitestConfig).toContain('functions:');
    expect(vitestConfig).toContain('lines:');
    expect(ciYaml).toContain('run: npm run test:coverage');
  });
});
