interface IconProps {
  size?: number;
  className?: string;
}

export function InpsRclLogoMark({ size = 24, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="var(--inpsrcl-color-accent)" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="13"
        stroke="var(--inpsrcl-color-accent-contrast)"
        strokeOpacity="0.16"
        strokeWidth="2"
      />
      <rect
        x="13"
        y="13"
        width="38"
        height="14"
        rx="4.5"
        fill="var(--inpsrcl-color-accent-contrast)"
      />
      <rect
        x="13"
        y="33"
        width="14"
        height="18"
        rx="4.5"
        fill="var(--inpsrcl-color-accent-contrast)"
        fillOpacity="0.72"
      />
      <rect
        x="33"
        y="33"
        width="18"
        height="18"
        rx="4.5"
        fill="var(--inpsrcl-color-accent-contrast)"
      />
    </svg>
  );
}

export function CommandIcon({ size = 15, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5.5 5.5H4a1.5 1.5 0 1 1 1.5-1.5v8A1.5 1.5 0 1 1 4 10.5h8a1.5 1.5 0 1 1-1.5 1.5V4A1.5 1.5 0 1 1 12 5.5h-1.5" />
    </svg>
  );
}

export function SunIcon({ size = 14, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8" cy="8" r="2.75" />
      <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
    </svg>
  );
}

export function MoonIcon({ size = 14, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.5 5.5 0 1 0 7 7Z" />
    </svg>
  );
}

export function MonitorIcon({ size = 14, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="2.5" width="12" height="8.5" rx="1.5" />
      <path d="M5.5 13.5h5M8 11v2.5" />
    </svg>
  );
}
