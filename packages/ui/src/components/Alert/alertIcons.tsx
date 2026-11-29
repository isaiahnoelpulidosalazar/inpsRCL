import type { ReactElement } from 'react';

export type AlertStatus = 'info' | 'success' | 'warning' | 'error';

export function AlertStatusIcon({ status }: { status: AlertStatus }): ReactElement {
  switch (status) {
    case 'success':
      return (
        <svg
          className="insrcl-alert__status-svg"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.65" />
          <path
            d="M6.75 10.25L9 12.5L13.5 7.75"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'warning':
      return (
        <svg
          className="insrcl-alert__status-svg"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M10 2.75L18 16.5H2L10 2.75Z"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path d="M10 8V11.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="10" cy="14" r="0.9" fill="currentColor" />
        </svg>
      );
    case 'error':
      return (
        <svg
          className="insrcl-alert__status-svg"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.65" />
          <path
            d="M7.5 7.5L12.5 12.5M12.5 7.5L7.5 12.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'info':
    default:
      return (
        <svg
          className="insrcl-alert__status-svg"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.65" />
          <path d="M10 9V13.75" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="10" cy="6.25" r="0.95" fill="currentColor" />
        </svg>
      );
  }
}

export function AlertDismissIcon(): ReactElement {
  return (
    <svg className="insrcl-alert__dismiss-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M4.25 4.25L11.75 11.75M11.75 4.25L4.25 11.75"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
