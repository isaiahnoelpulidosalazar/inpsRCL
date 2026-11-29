import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const args = new Set(process.argv.slice(2));

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function verifyLockfile() {
  const lockPath = path.join(repoRoot, 'package-lock.json');
  assert(
    fs.existsSync(lockPath),
    'Missing package-lock.json at repository root. Run npm install --package-lock-only to generate it.'
  );

  const rootPkg = readJson(path.join(repoRoot, 'package.json'));
  const lock = readJson(lockPath);

  assert(
    lock.lockfileVersion === 3,
    `Expected package-lock.json lockfileVersion 3, found ${String(lock.lockfileVersion)}.`
  );
  assert(
    lock.packages && typeof lock.packages === 'object',
    'package-lock.json is missing top-level packages map.'
  );

  const workspaceDirs = fs
    .readdirSync(path.join(repoRoot, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.posix.join('packages', entry.name))
    .filter((rel) => fs.existsSync(path.join(repoRoot, rel, 'package.json')));

  const expectedTargets = ['', ...workspaceDirs];
  const mismatches = [];

  for (const target of expectedTargets) {
    const manifestPath = target
      ? path.join(repoRoot, target, 'package.json')
      : path.join(repoRoot, 'package.json');
    const manifest = readJson(manifestPath);
    const lockEntry = lock.packages[target];

    if (!lockEntry) {
      mismatches.push(`Missing lockfile package entry for "${target || '.'}"`);
      continue;
    }

    if (lockEntry.name !== manifest.name) {
      mismatches.push(
        `Name mismatch for "${target || '.'}": manifest="${manifest.name}" lock="${lockEntry.name}"`
      );
    }

    if (lockEntry.version !== manifest.version) {
      mismatches.push(
        `Version mismatch for "${target || '.'}": manifest="${manifest.version}" lock="${lockEntry.version}"`
      );
    }

    for (const section of ['dependencies', 'devDependencies', 'peerDependencies']) {
      const manifestDeps = manifest[section] ?? {};
      const lockDeps = lockEntry[section] ?? {};
      for (const [depName, depRange] of Object.entries(manifestDeps)) {
        if (lockDeps[depName] !== depRange) {
          mismatches.push(
            `Out-of-sync ${section}.${depName} in "${target || '.'}": manifest="${depRange}" lock="${lockDeps[depName] ?? 'missing'}"`
          );
        }
      }
      for (const depName of Object.keys(lockDeps)) {
        if (!(depName in manifestDeps)) {
          mismatches.push(
            `Stale ${section}.${depName} in lockfile for "${target || '.'}" (removed from package.json)`
          );
        }
      }
    }
  }

  assert(
    mismatches.length === 0,
    `package-lock.json is out of sync with workspace manifests:\n  - ${mismatches.join('\n  - ')}`
  );

  const totalLockedPackages = Object.keys(lock.packages).length;
  console.log(
    `Lockfile verification PASSED (${rootPkg.name}, ${workspaceDirs.length} workspaces, ${totalLockedPackages} lockfile entries).`
  );
}

function runOutdatedReport() {
  const result = spawnSync('npm', ['outdated', '--include-workspace-root', '--json'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });

  if (result.error) {
    throw result.error;
  }

  const raw = (result.stdout || '').trim();
  if (!raw) {
    console.log('Dependency freshness: all workspace dependencies are up to date.');
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.log(raw);
    return;
  }

  const entries = Object.entries(parsed);
  if (entries.length === 0) {
    console.log('Dependency freshness: all workspace dependencies are up to date.');
    return;
  }

  console.log(`Dependency freshness report (${entries.length} outdated package entries):`);
  for (const [name, info] of entries) {
    const row = Array.isArray(info) ? info[0] : info;
    if (!row || typeof row !== 'object') continue;
    const current = row.current ?? 'missing';
    const wanted = row.wanted ?? '-';
    const latest = row.latest ?? '-';
    const location = row.dependent ?? row.location ?? 'root';
    console.log(`  ${name} (${location}): current=${current} wanted=${wanted} latest=${latest}`);
  }

  if (args.has('--strict-outdated')) {
    throw new Error(`Found ${entries.length} outdated dependency entries under --strict-outdated.`);
  }
}

function runAudit() {
  const auditArgs = ['audit', '--audit-level=high'];
  if (args.has('--prod')) {
    auditArgs.push('--omit=dev');
  }

  const result = spawnSync('npm', auditArgs, {
    cwd: repoRoot,
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`npm ${auditArgs.join(' ')} exited with status ${String(result.status)}.`);
  }
}

verifyLockfile();

if (args.has('--outdated')) {
  runOutdatedReport();
}

if (args.has('--audit')) {
  runAudit();
}
