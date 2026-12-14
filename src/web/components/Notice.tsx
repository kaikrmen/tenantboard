import type { ReactNode } from 'react';
import { useWords } from '../language.js';

interface NoticeProps {
  children: ReactNode;
  busy?: boolean;
  onRetry?: () => void;
}

/** One look for waiting, failing and having nothing to show. */
export function Notice({ children, busy = false, onRetry }: NoticeProps) {
  const words = useWords();
  return (
    <div className="notice" role={onRetry ? 'alert' : 'status'} data-busy={busy}>
      <p>{children}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          {words.tryAgain}
        </button>
      )}
    </div>
  );
}
