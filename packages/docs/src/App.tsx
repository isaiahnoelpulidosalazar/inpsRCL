import { INPSRCL_LIBRARY_INFO } from 'inpsrcl';

export function DocsShell() {
  return (
    <section aria-labelledby="docs-shell-heading">
      <h2 id="docs-shell-heading">{INPSRCL_LIBRARY_INFO.name} Documentation</h2>
      <p>
        Workspace documentation package for {INPSRCL_LIBRARY_INFO.name} v
        {INPSRCL_LIBRARY_INFO.version}.
      </p>
    </section>
  );
}

export default DocsShell;
