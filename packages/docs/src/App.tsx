import { INSRCL_LIBRARY_INFO } from 'insrcl';

export function DocsShell() {
  return (
    <section aria-labelledby="docs-shell-heading">
      <h2 id="docs-shell-heading">{INSRCL_LIBRARY_INFO.name} Documentation</h2>
      <p>
        Workspace documentation package for {INSRCL_LIBRARY_INFO.name} v
        {INSRCL_LIBRARY_INFO.version}.
      </p>
    </section>
  );
}

export default DocsShell;
