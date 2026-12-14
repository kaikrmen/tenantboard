import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useWords } from '../language.js';

interface PanelProps {
  title: string;
  onClose: () => void;
  side?: boolean;
  children: ReactNode;
}

/** A native modal dialog: the browser traps focus, closes on Escape and returns focus. */
export function Panel({ title, onClose, side = false, children }: PanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const words = useWords();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={side ? 'panel side' : 'panel'}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <header>
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="button quiet" onClick={() => dialog.current?.close()}>
          {words.close}
        </button>
      </header>
      {children}
    </dialog>
  );
}
