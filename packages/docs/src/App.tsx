import { INPSRCL_LIBRARY_INFO } from 'inpsrcl';

export function DocsShell() {
  return (
    <section aria-labelledby="docs-shell-heading">
      <h2
        id="docs-shell-heading"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <rect fill="#0f172a" width="64" height="64" rx="14" />
          <rect stroke="#334155" x="1" y="1" width="62" height="62" rx="13" strokeWidth="2" />
          <rect fill="#14b8a6" x="13" y="13" width="38" height="14" rx="4.5" />
          <rect fill="#5eead4" fillOpacity="0.72" x="13" y="33" width="14" height="18" rx="4.5" />
          <rect fill="#f8fafc" x="33" y="33" width="18" height="18" rx="4.5" />
        </svg>
        <span>{INPSRCL_LIBRARY_INFO.name} Documentation</span>
      </h2>
      <p>
        Workspace documentation package for {INPSRCL_LIBRARY_INFO.name} v
        {INPSRCL_LIBRARY_INFO.version}.
      </p>
    </section>
  );
}

export default DocsShell;
