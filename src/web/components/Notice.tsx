import type { ReactNode } from 'react';

interface NoticeProps {
  children: ReactNode;
  busy?: boolean;
  onRetry?: () => void;
}

/** One look for waiting, failing and having nothing to show. */
export function Notice({ children, busy = false, onRetry }: NoticeProps) {
  return (
    <div className="notice" role={onRetry ? 'alert' : 'status'} data-busy={busy}>
      <p>{children}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
