/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef, useState, type KeyboardEvent } from 'react';
import {
  INSRCL_LIBRARY_INFO,
  WORKSPACE_PACKAGES,
  type WorkspacePackageMeta,
} from 'insrcl';

export default function App() {
  const [activeId, setActiveId] = useState<WorkspacePackageMeta['id']>('ui');
  const tabRefs = useRef<Record<WorkspacePackageMeta['id'], HTMLButtonElement | null>>({
    ui: null,
    docs: null,
  });

  const activePackage =
    WORKSPACE_PACKAGES.find((pkg) => pkg.id === activeId) ?? WORKSPACE_PACKAGES[0];

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const count = WORKSPACE_PACKAGES.length;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextPkg = WORKSPACE_PACKAGES[nextIndex];
      setActiveId(nextPkg.id);
      tabRefs.current[nextPkg.id]?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <div className="flex items-baseline gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                insRCL
              </h1>
              <span className="font-mono text-xs font-medium text-teal-800">
                v{INSRCL_LIBRARY_INFO.version}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Zero-runtime-dependency React + TypeScript component library monorepo
            </p>
          </div>
          <div className="text-right font-mono text-xs text-slate-600">
            <div>npm workspaces</div>
            <div className="mt-0.5 text-slate-900">
              runtime deps: {INSRCL_LIBRARY_INFO.runtimeDependencies}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <section aria-labelledby="workspace-overview-heading">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="workspace-overview-heading"
                className="text-lg font-semibold text-slate-950"
              >
                Monorepo Workspaces
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Select a workspace package to inspect its entry point, role, and scaffolded folders.
              </p>
            </div>
            <p className="font-mono text-xs text-slate-500">
              stylesheet: {INSRCL_LIBRARY_INFO.stylesheetExport}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Workspace packages"
            className="mt-6 flex border-b border-slate-200"
          >
            {WORKSPACE_PACKAGES.map((pkg, index) => {
              const isSelected = pkg.id === activeId;
              return (
                <button
                  key={pkg.id}
                  ref={(el) => {
                    tabRefs.current[pkg.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${pkg.id}`}
                  aria-selected={isSelected}
                  aria-controls={`panel-${pkg.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveId(pkg.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    isSelected
                      ? 'border-teal-700 text-slate-950'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  <span className="font-mono">{pkg.packageName}</span>{' '}
                  <span className="ml-1.5 text-xs font-normal text-slate-500">
                    ({pkg.path})
                  </span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            id={`panel-${activePackage.id}`}
            aria-labelledby={`tab-${activePackage.id}`}
            tabIndex={0}
            className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-base font-semibold text-slate-950">
                  {activePackage.packageName}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {activePackage.role}
                </p>

                <dl className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Workspace Path</dt>
                    <dd className="font-mono text-xs text-slate-900">
                      {activePackage.path}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Entry Point</dt>
                    <dd className="font-mono text-xs text-slate-900">
                      {activePackage.entryPoint}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Scaffolded Directories
                </h4>
                <ul className="mt-3 space-y-2 font-mono text-xs text-slate-800">
                  {activePackage.directories.map((dir) => (
                    <li
                      key={dir}
                      className="flex items-center gap-2 rounded bg-white px-3 py-2 border border-slate-200/80"
                    >
                      <span className="text-teal-700" aria-hidden="true">
                        /
                      </span>
                      <span>{dir}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
