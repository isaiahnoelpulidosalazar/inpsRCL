// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(import.meta.dirname, '../../..');

describe('Release GitHub Actions workflow', () => {
  it('triggers on version tags/releases, enables id-token provenance, and runs full CI checks before npm publish', () => {
    const releasePath = path.join(repoRoot, '.github/workflows/release.yml');
    expect(fs.existsSync(releasePath)).toBe(true);

    const yaml = fs.readFileSync(releasePath, 'utf8');

    expect(yaml).toContain('tags:');
    expect(yaml).toContain("'v*'");
    expect(yaml).toContain('release:');
    expect(yaml).toContain('published');
    expect(yaml).toContain('id-token: write');
    expect(yaml).toContain('contents: read');
    expect(yaml).toContain("registry-url: 'https://registry.npmjs.org'");

    expect(yaml).toContain('npm run lint');
    expect(yaml).toContain('npm run format:check');
    expect(yaml).toContain('npm run typecheck');
    expect(yaml).toContain('npm run build:ui');
    expect(yaml).toContain('npm run check:ui');
    expect(yaml).toContain('npm test');
    expect(yaml).toContain('npm run build');

    expect(yaml).toContain("node-version: '24'");
    expect(yaml).toContain('npm publish --workspace=inpsrcl --provenance --access public');
    expect(yaml).not.toContain('NODE_AUTH_TOKEN');
    expect(yaml).not.toContain('NPM_TOKEN');
  });
});
